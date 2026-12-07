import "server-only";
import type { PoolClient } from "pg";
import type {
  EventRepository,
  AuditRepository,
} from "@/backend/modules/records/repository/contracts";
import { insertRow } from "@/backend/infrastructure/database/scoped-records";
export function eventRepository(
  c: PoolClient,
  farmId: string,
): EventRepository {
  return {
    create: (input) => insertRow(c, farmId, "events", input),
    async latestDate(lotId, animalId) {
      return (
        (
          await c.query(
            "select max(date)::text as date from porcigestion.events where farm_id=$1 and not voided and (($2::uuid is not null and (lot_id=$2 or details->>'target_id'=$2::text)) or ($3::uuid is not null and animal_id=$3))",
            [farmId, lotId || null, animalId || null],
          )
        ).rows[0]?.date || null
      );
    },
    async duplicatePurchase(invoice, contactId, excludeId) {
      return !!(
        await c.query(
          "select id from porcigestion.events where farm_id=$1 and not voided and kind='purchase' and details->>'invoice'=$2 and details->>'contact_id'=$3 and id<>$4",
          [farmId, invoice, contactId, excludeId],
        )
      ).rowCount;
    },
    async duplicateBirth(lotId, piglet, excludeId) {
      return !!(
        await c.query(
          "select id from porcigestion.events where farm_id=$1 and not voided and lot_id=$2 and kind='birth' and details->>'piglet'=$3 and id<>$4",
          [farmId, lotId, String(piglet), excludeId],
        )
      ).rowCount;
    },
    async assignLitter(id, lotId, quantity) {
      await c.query(
        "update porcigestion.events set lot_id=$1,quantity=$2 where id=$3 and farm_id=$4",
        [lotId, quantity, id, farmId],
      );
    },
  };
}
export function auditRepository(
  c: PoolClient,
  farmId: string,
): AuditRepository {
  return {
    async hasRequest(requestId) {
      return !!(
        await c.query(
          "select id from porcigestion.audits where farm_id=$1 and details->>'request_id'=$2",
          [farmId, requestId],
        )
      ).rowCount;
    },
    async record(actorId, action, entityId, details) {
      await c.query(
        "insert into porcigestion.audits(farm_id,actor_id,action,entity_id,details) values($1,$2,$3,$4,$5)",
        [farmId, actorId, action, entityId, JSON.stringify(details)],
      );
    },
  };
}
