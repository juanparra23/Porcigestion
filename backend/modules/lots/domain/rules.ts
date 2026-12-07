import { BusinessRuleError } from "@/shared/errors";
import { dateOnly } from "@/backend/shared/domain/values";
import type { Lot } from "@/backend/modules/lots/repository/contracts";
export function assertCapacity(
  occupancy: { capacity: number; used: number } | undefined,
  incoming: number,
) {
  if (!occupancy || occupancy.used + incoming > occupancy.capacity)
    throw new BusinessRuleError("El corral no tiene capacidad suficiente.");
}
export function assertLotDate(lot: Lot, date?: string) {
  if (date && date < dateOnly(lot.start_date))
    throw new BusinessRuleError("La fecha es anterior al ingreso del lote.");
}
export function assertLotExit(lot: Lot, quantity: number, weight: number) {
  if (quantity > lot.current_count)
    throw new BusinessRuleError(
      "La cantidad supera los animales disponibles del lote.",
    );
  if (weight > Number(lot.current_weight))
    throw new BusinessRuleError(
      "El peso de salida supera el último peso total registrado. Registra primero un pesaje actualizado.",
    );
}
export function assertPopulated(lot: Lot, action: string) {
  if (!lot.current_count)
    throw new BusinessRuleError(`El lote no tiene animales para ${action}.`);
}
