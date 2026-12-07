import { BusinessRuleError } from "@/shared/errors";
import type { Animal } from "@/backend/modules/animals/repository/contracts";
export function assertActive(animal: Animal) {
  if (["Muerte", "Descarte"].includes(animal.status))
    throw new BusinessRuleError("El animal ya salió de la granja.");
}
export function assertFemale(animal: Animal) {
  assertActive(animal);
  if (animal.sex !== "Hembra")
    throw new BusinessRuleError("Este registro requiere una hembra.");
}
