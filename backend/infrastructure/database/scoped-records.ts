import "server-only";
import type { PoolClient } from "pg";
import { BusinessRuleError } from "@/shared/errors";
const tables = [
  "areas",
  "sales",
  "sale_lines",
  "animals",
  "lots",
  "corrals",
  "products",
  "contacts",
  "ledger",
  "tasks",
  "events",
  "stock_movements",
] as const;
export type TableName = (typeof tables)[number];
export async function requireRow<T extends object>(
  client: PoolClient,
  farmId: string,
  table: TableName,
  id: string,
): Promise<T> {
  if (!tables.includes(table)) throw new Error("Invalid repository table");
  const result = await client.query(
    `select * from porcigestion.${table} where id=$1 and farm_id=$2${["lots", "events", "tasks", "ledger", "stock_movements", "sales"].includes(table) ? " and not voided" : ""} for update`,
    [id, farmId],
  );
  if (!result.rows[0])
    throw new BusinessRuleError(
      "El registro seleccionado no pertenece a tu granja.",
    );
  return result.rows[0];
}
export async function insertRow(
  client: PoolClient,
  farmId: string,
  table: TableName,
  values: object,
): Promise<string> {
  const entries = Object.entries(values).filter(
    ([, value]) => value !== undefined,
  );
  if (
    !tables.includes(table) ||
    entries.some(([key]) => !/^[a-z_]+$/.test(key))
  )
    throw new Error("Invalid repository columns");
  const result = await client.query(
    `insert into porcigestion.${table}(farm_id,${entries.map(([key]) => key).join(",")}) values($1,${entries.map((_, i) => `$${i + 2}`).join(",")}) returning id`,
    [farmId, ...entries.map(([, value]) => value)],
  );
  return result.rows[0].id;
}
