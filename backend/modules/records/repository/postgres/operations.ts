import "server-only";
import type { PoolClient } from "pg";
import type { OperationRepository } from "../operations";
import type { RecordedOperation } from "@/shared/contracts/operations";
import { ConflictError } from "@/shared/errors";

const tables = new Set([
  "animals",
  "corrals",
  "areas",
  "lots",
  "products",
  "contacts",
  "events",
  "tasks",
  "stock_movements",
  "ledger",
  "members",
]);
const softDeleted = new Set([
  "lots",
  "events",
  "tasks",
  "stock_movements",
  "ledger",
]);
function tableName(table: string) {
  if (!tables.has(table))
    throw new Error("Unsupported operation journal table");
  return `porcigestion.${table}`;
}
export function operationRepository(
  client: PoolClient,
  farmId: string,
): OperationRepository {
  return {
    async phase(value) {
      await client.query(
        "select set_config('porcigestion.change_phase',$1,true)",
        [value],
      );
    },
    async begin(actorId, id, action, payload) {
      await client.query(
        "select set_config('porcigestion.change_phase','APPLY',true)",
      );
      await client.query(
        "insert into porcigestion.operations(id,farm_id,actor_id,action,payload) values($1,$2,$3,$4,$5)",
        [id, farmId, actorId, action, JSON.stringify(payload)],
      );
      await client.query(
        "select set_config('porcigestion.operation_id',$1,true),set_config('porcigestion.farm_id',$2,true)",
        [id, farmId],
      );
    },
    async complete(id, entityId) {
      await client.query(
        "update porcigestion.operations set entity_id=$3 where farm_id=$1 and id=$2",
        [farmId, id, entityId],
      );
    },
    async find(id) {
      return (
        await client.query<RecordedOperation>(
          "select id,action,status,payload,entity_id,reason from porcigestion.operations where farm_id=$1 and id=$2",
          [farmId, id],
        )
      ).rows[0];
    },
    async changes(id) {
      return (
        await client.query(
          "select id::text,table_name,record_id,before_row,after_row from porcigestion.operation_changes where farm_id=$1 and operation_id=$2 and phase='APPLY' order by id",
          [farmId, id],
        )
      ).rows;
    },
    async matches(change) {
      const current = (
        await client.query(
          `select to_jsonb(t) as data from ${tableName(change.table_name)} t where farm_id=$1 and id=$2`,
          [farmId, change.record_id],
        )
      ).rows[0];
      if (!change.after_row) return !current;
      if (!current) return false;
      return (
        (
          await client.query("select $1::jsonb=$2::jsonb as equal", [
            JSON.stringify(current.data),
            JSON.stringify(change.after_row),
          ])
        ).rows[0].equal === true
      );
    },
    async hasDependents(operationId, changes) {
      const ids = [...new Set(changes.map((change) => change.record_id))];
      return !!(
        await client.query(
          `select 1 from porcigestion.operation_changes c
         join porcigestion.operations o on o.farm_id=c.farm_id and o.id=c.operation_id
         join porcigestion.operations original on original.farm_id=o.farm_id and original.id=$2
         cross join lateral jsonb_each(coalesce(c.after_row,'{}'::jsonb)) entry
         where c.farm_id=$1 and c.operation_id<>$2 and c.phase='APPLY' and o.status='APPLIED'
         and o.created_at>original.created_at and o.action<>'reverse_operation'
         and entry.key not in ('id','farm_id','actor_id','user_id')
         and entry.value #>> '{}' = any($3::text[]) limit 1`,
          [farmId, operationId, ids],
        )
      ).rowCount;
    },
    async restore(change) {
      const table = tableName(change.table_name);
      if (!change.before_row) {
        if (softDeleted.has(change.table_name)) {
          const lifecycle =
            change.table_name === "lots"
              ? ",current_count=0,current_weight=0,status='CERRADO',closed_on=greatest(start_date,(now() at time zone 'America/Bogota')::date)"
              : "";
          await client.query(
            `update ${table} set voided=true${lifecycle} where farm_id=$1 and id=$2`,
            [farmId, change.record_id],
          );
        } else
          await client.query(
            `delete from ${table} where farm_id=$1 and id=$2`,
            [farmId, change.record_id],
          );
        return;
      }
      if (
        change.before_row.farm_id !== farmId ||
        change.before_row.id !== change.record_id
      )
        throw new ConflictError("El historial no coincide con el registro.");
      const columns = Object.keys(change.before_row);
      if (columns.some((column) => !/^[a-z_]+$/.test(column)))
        throw new Error("Invalid journal column");
      const names = columns.map((column) => `"${column}"`).join(",");
      const values = columns.map((column) => `restored."${column}"`).join(",");
      await client.query(
        `update ${table} set (${names})=(select ${values} from jsonb_populate_record(null::${table},$3::jsonb) restored) where farm_id=$1 and id=$2`,
        [farmId, change.record_id, JSON.stringify(change.before_row)],
      );
    },
    async reverseDerived(originalId, requestId, actorId) {
      // Immutable animal movements are compensated, never rewritten.
      await client.query(
        `insert into porcigestion.livestock_movements(farm_id,type,date,source_lot_id,destination_lot_id,quantity,total_weight_kg,actor_id,request_id,reversal_of_id,notes)
        select farm_id,'REVERSO',(now() at time zone 'America/Bogota')::date,destination_lot_id,source_lot_id,quantity,total_weight_kg,$3,gen_random_uuid(),id,'Anulación auditada: ' || $4::text
        from porcigestion.livestock_movements where farm_id=$1 and request_id=$2 and type<>'REVERSO'`,
        [farmId, originalId, actorId, requestId],
      );
      await client.query(
        "update porcigestion.sales set status='ANULADA',voided=true where farm_id=$1 and request_id=$2",
        [farmId, originalId],
      );
      await client.query(
        "update porcigestion.lot_weighings set voided=true where farm_id=$1 and request_id=$2",
        [farmId, originalId],
      );
    },
    async markReversed(originalId, requestId, reason) {
      await client.query(
        "update porcigestion.operations set status='REVERSED',reversed_by=$3,reason=$4 where farm_id=$1 and id=$2",
        [farmId, originalId, requestId, reason],
      );
    },
    async markReplacement(id, originalId, action, payload) {
      await client.query(
        "update porcigestion.operations set replacement_of=$3,action=$4,payload=$5 where farm_id=$1 and id=$2",
        [farmId, id, originalId, action, JSON.stringify(payload)],
      );
    },
  };
}
