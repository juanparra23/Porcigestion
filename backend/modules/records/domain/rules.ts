import { BusinessRuleError } from "@/shared/errors";
export function assertFinancialLimit(amount: number) {
  if (amount > 1000000000000)
    throw new BusinessRuleError(
      "El valor total excede el límite permitido. Verifica cantidades y precios.",
    );
}
