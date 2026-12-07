import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import {
  assertCapacity,
  assertLotDate,
} from "@/backend/modules/lots/domain/rules";
import { BusinessRuleError, ConflictError } from "@/shared/errors";
export async function requireAvailableCorral(
  ctx: CommandExecution,
  id: string,
  stage: string,
  excludeLot?: string,
) {
  const corral = await ctx.repositories.corrals.require(id);
  const area = await ctx.repositories.corrals.requireArea(corral.area_id);
  if (!corral.active || !area.active)
    throw new BusinessRuleError("El área o el corral están inactivos.");
  if (area.stage !== stage)
    throw new BusinessRuleError(
      "La etapa del lote debe coincidir con el área del corral.",
    );
  if (await ctx.repositories.corrals.openLot(id, excludeLot))
    throw new ConflictError(
      "Este corral ya tiene un lote abierto. Selecciona un corral disponible.",
    );
  return corral;
}
export async function loadLot(
  ctx: CommandExecution,
  id: string,
  date?: string,
) {
  const lot = await ctx.repositories.lots.require(id);
  assertLotDate(lot, date);
  return lot;
}
export async function ensureCapacity(
  ctx: CommandExecution,
  corralId: string,
  incoming: number,
  excludeLot?: string,
) {
  assertCapacity(
    await ctx.repositories.corrals.occupancy(corralId, excludeLot),
    incoming,
  );
}
