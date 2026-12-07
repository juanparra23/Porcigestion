import { BusinessRuleError } from "@/shared/errors";
export function assertPayment(amount: number, paid: number) {
  if (paid > amount)
    throw new BusinessRuleError("El abono no puede superar el valor total.");
}
