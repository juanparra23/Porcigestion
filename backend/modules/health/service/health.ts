import type { RecordTreatmentDto } from "../dto/record-treatment";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { BusinessRuleError } from "@/shared/errors";
import { round } from "@/backend/shared/domain/values";
import { loadLot } from "@/backend/modules/lots/public";
import { assertActive } from "@/backend/modules/animals/public";
import { assertConsumable } from "@/backend/modules/inventory/public";
import { moveStock } from "@/backend/modules/inventory/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function recordTreatment(
  p: RecordTreatmentDto,
  ctx: CommandExecution,
) {
  const lot = p.lot_id ? await loadLot(ctx, p.lot_id, p.date) : undefined;
  const animal = p.animal_id
    ? await ctx.repositories.animals.require(p.animal_id)
    : undefined;
  if (animal) assertActive(animal);
  if (lot && !lot.current_count)
    throw new BusinessRuleError("El lote no tiene animales disponibles.");
  const product = await ctx.repositories.inventory.require(p.product_id);
  assertConsumable(product, p.date, "treatment");
  const amount = round(p.quantity * Number(product.unit_cost));
  await recordEvent(ctx, "treatment", { ...p, amount }, p, lot || animal);
  await moveStock(ctx, product, -p.quantity, Number(product.unit_cost));
  if (lot) await ctx.repositories.lots.addCost(lot.id, "other", amount);
  if (p.next_date)
    await ctx.repositories.calendar.create({
      title: `Próxima aplicación · ${product.name}`,
      kind: "Tratamiento",
      due_date: p.next_date,
      animal_id: p.animal_id || null,
      lot_id: p.lot_id || null,
    });
  return ctx.eventId;
}

export function createHealthService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    recordTreatment: bindOperation("treatment", recordTreatment, dependencies),
    listHealth: bindQuery(
      {
        collection: "events",
        views: ["health"],
        kinds: ["treatment", "temperature"],
      },
      queries,
    ),
  };
}
