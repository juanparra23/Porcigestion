import { BusinessRuleError } from "@/shared/errors";
import { dateOnly } from "@/backend/shared/domain/values";
import type { Product } from "@/backend/modules/inventory/repository/contracts";
export function stockBalance(product: Product, delta: number) {
  const balance = Number(product.stock) + delta;
  if (balance < 0)
    throw new BusinessRuleError("No hay existencias suficientes en bodega.");
  return balance;
}
export function assertConsumable(
  product: Product,
  date: string,
  kind: "feed" | "treatment",
) {
  if (
    kind === "feed" &&
    (product.category !== "Concentrado" || product.unit !== "kg")
  )
    throw new BusinessRuleError(
      "El alimento debe ser un concentrado registrado en kg.",
    );
  if (
    kind === "treatment" &&
    !["Medicamento", "Vacuna"].includes(product.category)
  )
    throw new BusinessRuleError("Selecciona un medicamento o vacuna.");
  if (product.expires_on && dateOnly(product.expires_on) < date)
    throw new BusinessRuleError("El producto está vencido.");
}
export function weightedCost(product: Product, quantity: number, cost: number) {
  return (
    (Number(product.stock) * Number(product.unit_cost) + quantity * cost) /
    (Number(product.stock) + quantity)
  );
}
