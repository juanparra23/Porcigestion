import { BusinessRuleError } from "@/shared/errors";
import type { Animal } from "@/backend/modules/animals/public";
export function assertService(animal: Animal, date: string, checkDate: string) {
  if (["Gestante", "Lactante", "Servida"].includes(animal.status))
    throw new BusinessRuleError(
      "Revisa el estado de la hembra antes de registrar otro servicio.",
    );
  if (checkDate <= date)
    throw new BusinessRuleError(
      "El control de gestación debe ser posterior al servicio.",
    );
}
export function assertDiagnosis(animal: Animal) {
  if (!["Servida", "Gestante"].includes(animal.status))
    throw new BusinessRuleError("La hembra no tiene un servicio activo.");
}
