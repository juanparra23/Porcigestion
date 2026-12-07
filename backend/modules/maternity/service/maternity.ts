import type { RecordFarrowingDto } from "../dto/record-farrowing";
import type { RecordBirthDto } from "../dto/record-birth";
import type { RecordTemperatureDto } from "../dto/record-temperature";
import type { AdoptPigletsDto } from "../dto/adopt-piglets";
import type { WeanLitterDto } from "../dto/wean-litter";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { assertChronology } from "@/backend/shared/services/command.service";
import { BusinessRuleError, ConflictError } from "@/shared/errors";
import { assertFemale } from "@/backend/modules/animals/public";
import { assertPopulated } from "@/backend/modules/lots/public";
import { ensureCapacity, loadLot } from "@/backend/modules/lots/public";
import { requireAvailableCorral } from "@/backend/modules/lots/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function recordFarrowing(
  p: RecordFarrowingDto,
  ctx: CommandExecution,
) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertFemale(animal);
  if (animal.status === "Lactante")
    throw new BusinessRuleError("La hembra ya tiene una camada en lactancia.");
  if (p.wean_date <= p.date)
    throw new BusinessRuleError("El destete debe ser posterior al parto.");
  await requireAvailableCorral(ctx, p.corral_id, "Lactancia");
  await ensureCapacity(
    ctx,
    p.corral_id,
    p.alive + (animal.corral_id === p.corral_id ? 0 : 1),
  );
  await recordEvent(ctx, "farrowing", p, p, animal);
  const litter = await ctx.repositories.lots.create({
    code: p.code,
    stage: "Lactancia",
    corral_id: p.corral_id,
    mother_id: animal.id,
    initial_count: p.alive,
    current_count: p.alive,
    start_date: p.date,
    initial_weight: p.weight,
    current_weight: p.weight,
  });
  await ctx.repositories.events.assignLitter(ctx.eventId, litter, p.alive);
  await ctx.repositories.lots.recordMovement({
    type: "ENTRADA",
    date: p.date,
    destination: litter,
    quantity: p.alive,
    weight: p.weight,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
  });
  await ctx.repositories.animals.setStatus(animal.id, "Lactante", true);
  if (animal.corral_id !== p.corral_id)
    await ctx.repositories.animals.move(animal.id, p.corral_id);
  await ctx.repositories.calendar.completeForAnimal(animal.id, [
    "Parto",
    "Control de gestación",
  ]);
  await ctx.repositories.calendar.create({
    title: `Destete · ${p.code}`,
    kind: "Destete",
    due_date: p.wean_date,
    animal_id: animal.id,
    lot_id: litter,
  });
  return ctx.eventId;
}
export async function recordBirth(p: RecordBirthDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  if (lot.stage !== "Lactancia" || p.piglet > lot.initial_count)
    throw new BusinessRuleError("Verifica la camada y el número de lechón.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))
    throw new BusinessRuleError("Ingresa la hora en formato HH:mm.");
  if (
    await ctx.repositories.events.duplicateBirth(lot.id, p.piglet, ctx.eventId)
  )
    throw new ConflictError("Este lechón ya tiene un registro de nacimiento.");
  await recordEvent(ctx, "birth", p, p, lot);
  return ctx.eventId;
}
export async function recordTemperature(
  p: RecordTemperatureDto,
  ctx: CommandExecution,
) {
  const animal = await ctx.repositories.animals.require(p.animal_id);
  assertFemale(animal);
  await recordEvent(ctx, "temperature", p, p, animal);
  return ctx.eventId;
}
export async function weanLitter(p: WeanLitterDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  assertPopulated(lot, "trasladar");
  if (lot.stage !== "Lactancia")
    throw new BusinessRuleError(
      "Solo se pueden destetar camadas en lactancia.",
    );
  await requireAvailableCorral(ctx, p.corral_id, "Precebo", lot.id);
  await ensureCapacity(ctx, p.corral_id, lot.current_count, lot.id);
  await recordEvent(ctx, "weaning", p, p, lot);
  await ctx.repositories.lots.transfer(
    lot.id,
    p.corral_id,
    "Precebo",
    p.weight,
  );
  if (lot.mother_id)
    await ctx.repositories.animals.setStatus(lot.mother_id, "Activo");
  await ctx.repositories.calendar.completeForLot(lot.id, "Destete");
  return ctx.eventId;
}
export async function adoptPiglets(p: AdoptPigletsDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date),
    target = await loadLot(ctx, p.target_id, p.date);
  await assertChronology({ date: p.date, lot_id: target.id }, ctx.repositories);
  if (
    lot.id === target.id ||
    lot.stage !== "Lactancia" ||
    target.stage !== "Lactancia"
  )
    throw new BusinessRuleError(
      "Selecciona dos camadas diferentes en lactancia.",
    );
  assertPopulated(target, "recibir adopciones");
  if (p.quantity > lot.current_count || p.weight > Number(lot.current_weight))
    throw new BusinessRuleError(
      "No hay suficientes lechones o peso en la camada de origen.",
    );
  if (target.corral_id !== lot.corral_id) {
    if (!target.corral_id)
      throw new BusinessRuleError("La camada receptora necesita un corral.");
    await ensureCapacity(ctx, target.corral_id, p.quantity);
  }
  await recordEvent(ctx, "adoption", p, p, lot);
  await ctx.repositories.lots.adjust(lot.id, -p.quantity, -p.weight);
  await ctx.repositories.lots.adjust(target.id, p.quantity, p.weight);
  if (p.quantity === lot.current_count) {
    if (lot.mother_id)
      await ctx.repositories.animals.setStatus(lot.mother_id, "Activo");
    await ctx.repositories.calendar.completeForLot(lot.id, "Destete");
  }
  await ctx.repositories.lots.recordMovement({
    type: "TRASLADO",
    date: p.date,
    source: lot.id,
    destination: target.id,
    quantity: p.quantity,
    weight: p.weight,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
  });
  return ctx.eventId;
}

export function createMaternityService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    recordFarrowing: bindOperation("farrowing", recordFarrowing, dependencies),
    recordBirth: bindOperation("birth", recordBirth, dependencies),
    recordTemperature: bindOperation(
      "temperature",
      recordTemperature,
      dependencies,
    ),
    adoptPiglets: bindOperation("adoption", adoptPiglets, dependencies),
    weanLitter: bindOperation("weaning", weanLitter, dependencies),
    listMaternity: bindQuery(
      {
        collection: "events",
        views: ["maternity"],
        kinds: ["farrowing", "birth", "temperature", "adoption", "weaning"],
      },
      queries,
    ),
  };
}
