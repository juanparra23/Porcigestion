import type { CreateLotDto } from "../dto/create-lot";
import type { CreateAreaDto } from "../dto/create-area";
import type { CreateCorralDto } from "../dto/create-corral";
import type { RecordMortalityDto } from "../dto/record-mortality";
import type { RecordWeightDto } from "../dto/record-weight";
import type { TransferLotDto } from "../dto/transfer-lot";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import {
  ensureCapacity,
  loadLot,
  requireAvailableCorral,
} from "@/backend/modules/lots/service/lot-reference";
import {
  assertLotExit,
  assertPopulated,
} from "@/backend/modules/lots/domain/rules";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function registerCorral(
  p: CreateCorralDto,
  ctx: CommandExecution,
) {
  const areaId =
    p.area_id || (await ctx.repositories.corrals.defaultArea(p.stage));
  const area = await ctx.repositories.corrals.requireArea(areaId);
  return ctx.repositories.corrals.create({
    ...p,
    area_id: areaId,
    stage: area.stage,
  });
}
export async function registerArea(p: CreateAreaDto, ctx: CommandExecution) {
  return ctx.repositories.corrals.createArea(p);
}
export async function openLot(p: CreateLotDto, ctx: CommandExecution) {
  await requireAvailableCorral(ctx, p.corral_id, p.stage);
  await ensureCapacity(ctx, p.corral_id, p.quantity);
  const id = await ctx.repositories.lots.create({
    code: p.code,
    stage: p.stage,
    corral_id: p.corral_id,
    initial_count: p.quantity,
    current_count: p.quantity,
    start_date: p.date,
    initial_weight: p.weight,
    current_weight: p.weight,
    other_cost: p.amount,
    initial_age_days: p.age_days,
  });
  await ctx.repositories.events.create({
    kind: "lot",
    date: p.date,
    lot_id: id,
    quantity: p.quantity,
    weight: p.weight,
    amount: p.amount,
    notes: p.notes || "",
    details: p,
    actor_id: ctx.actor.id,
    request_id: ctx.requestId,
  });
  await ctx.repositories.lots.recordMovement({
    type: "ENTRADA",
    date: p.date,
    destination: id,
    quantity: p.quantity,
    weight: p.weight,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
  });
  return id;
}
export async function recordMortality(
  p: RecordMortalityDto,
  ctx: CommandExecution,
) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  assertLotExit(lot, p.quantity, p.weight);
  await recordEvent(ctx, "mortality", p, p, lot);
  await ctx.repositories.lots.takeOut(
    lot.id,
    lot.current_count - p.quantity,
    p.weight,
    0,
  );
  await ctx.repositories.lots.recordMovement({
    type: "MORTALIDAD",
    date: p.date,
    source: lot.id,
    quantity: p.quantity,
    weight: p.weight,
    cause: p.cause,
    sex: p.sex,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
  });
  return ctx.eventId;
}
export async function recordWeight(p: RecordWeightDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  assertPopulated(lot, "pesar");
  await recordEvent(ctx, "weight", p, p, lot);
  await ctx.repositories.lots.setWeight(lot.id, p.weight);
  await ctx.repositories.lots.recordWeighing({
    lotId: lot.id,
    date: p.date,
    population: lot.current_count,
    weight: p.weight,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
  });
  return ctx.eventId;
}
export async function transferLot(p: TransferLotDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  assertPopulated(lot, "trasladar");
  await requireAvailableCorral(ctx, p.corral_id, p.stage, lot.id);
  await ensureCapacity(ctx, p.corral_id, lot.current_count, lot.id);
  await recordEvent(ctx, "transfer", p, p, lot);
  await ctx.repositories.lots.transfer(
    lot.id,
    p.corral_id,
    p.stage,
    lot.current_weight,
  );
  return ctx.eventId;
}

export function createLotsService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    createArea: bindOperation("area", registerArea, dependencies),
    listAreas: bindQuery({ collection: "areas", views: ["lots"] }, queries),
    createLot: bindOperation("lot", openLot, dependencies),
    createCorral: bindOperation("corral", registerCorral, dependencies),
    recordMortality: bindOperation("mortality", recordMortality, dependencies),
    recordWeight: bindOperation("weight", recordWeight, dependencies),
    transferLot: bindOperation("transfer", transferLot, dependencies),
    listLots: bindQuery({ collection: "lots", views: ["lots"] }, queries),
    listCorrals: bindQuery({ collection: "corrals", views: ["lots"] }, queries),
  };
}
