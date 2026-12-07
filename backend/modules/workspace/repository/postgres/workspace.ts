import "server-only";
import type { PoolClient } from "pg";
import type { FarmMembership } from "@/backend/modules/farms/public";
import type { Snapshot } from "@/shared/contracts/farm";
import { canView, isFarmAdmin } from "@/shared/security/permissions";
type User = { id: string; email: string };
export async function readWorkspace(
  c: PoolClient,
  user: User,
  platformAdmin: boolean,
  farm: FarmMembership | undefined,
): Promise<Snapshot> {
  const isOwner = farm?.owner_id === user.id;
  const isAdmin = !!farm && isFarmAdmin(farm.role, isOwner);
  const data: Record<string, unknown> = {
    platform_admin: platformAdmin,
    farm: farm ? { ...farm, is_owner: isOwner, is_admin: isAdmin } : null,
  };
  // Read through the RLS role, even though server credentials own the tables.
  await c.query("select set_config('request.jwt.claim.sub',$1,true)", [
    user.id,
  ]);
  await c.query("set local role authenticated");
  for (const [key, table] of Object.entries({
    areas: "areas",
    corrals: "corrals",
    animals: "animals",
    lots: "lots",
    products: "products",
    contacts: "contacts",
    events: "events",
    tasks: "tasks",
    ledger: "ledger",
    movements: "stock_movements",
    audits: "audits",
    members: "members",
  })) {
    // Table names originate only in this constant map.
    data[key] =
      farm && (key !== "audits" || isAdmin)
        ? (
            await c.query(
              `select * from porcigestion.${table} where farm_id=$1${["lots", "events", "tasks", "ledger", "stock_movements"].includes(table) ? " and not voided" : ""} order by ${["events", "audits", "stock_movements"].includes(table) ? "created_at desc" : table === "tasks" ? "due_date" : "id"}`,
              [farm.id],
            )
          ).rows
        : [];
  }
  if (farm && !isAdmin) {
    const read = (view: string) =>
      canView(farm.role, view, isOwner, farm.permissions);
    // Only minimal reference data needed by authorized forms is read with the server role.
    // Full table data remains protected by RLS and module permissions.
    await c.query("reset role");
    const references = [
      {
        key: "animals",
        module: "animals",
        needed: ["lots", "reproduction", "maternity", "health", "calendar"],
        table: "animals",
        columns: "id,tag,sex,status,category,parity,corral_id",
      },
      {
        key: "lots",
        module: "lots",
        needed: ["feeding", "maternity", "health", "sales", "calendar"],
        table: "lots",
        columns:
          "id,code,stage,corral_id,mother_id,current_count,current_weight,start_date",
      },
      {
        key: "corrals",
        module: "lots",
        needed: ["animals", "maternity"],
        table: "corrals",
        columns: "id,code,stage,capacity",
      },
      {
        key: "products",
        module: "inventory",
        needed: ["feeding", "health", "purchases"],
        table: "products",
        columns: "id,name,category,unit,stock,minimum,expires_on",
      },
    ];
    for (const reference of references)
      if (!read(reference.module) && reference.needed.some(read))
        data[reference.key] = (
          await c.query(
            `select ${reference.columns} from porcigestion.${reference.table} where farm_id=$1${reference.table === "lots" ? " and not voided" : ""} order by id`,
            [farm.id],
          )
        ).rows;
  }
  return JSON.parse(JSON.stringify(data));
}
