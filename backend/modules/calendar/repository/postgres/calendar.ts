import "server-only";
import type { PoolClient } from "pg";
import type { CalendarRepository } from "@/backend/modules/calendar/repository/contracts";
import { insertRow } from "@/backend/infrastructure/database/scoped-records";
export function calendarRepository(
  c: PoolClient,
  farmId: string,
): CalendarRepository {
  return {
    create: (input) => insertRow(c, farmId, "tasks", input),
    async complete(id) {
      return !!(
        await c.query(
          "update porcigestion.tasks set status='Completada' where id=$1 and farm_id=$2 returning id",
          [id, farmId],
        )
      ).rowCount;
    },
    async completeForAnimal(animalId, kinds) {
      await c.query(
        "update porcigestion.tasks set status='Completada' where farm_id=$1 and animal_id=$2 and status='Pendiente' and ($3::text[] is null or kind=any($3::text[]))",
        [farmId, animalId, kinds || null],
      );
    },
    async completeForLot(lotId, kind) {
      await c.query(
        "update porcigestion.tasks set status='Completada' where farm_id=$1 and lot_id=$2 and kind=$3 and status='Pendiente'",
        [farmId, lotId, kind],
      );
    },
  };
}
