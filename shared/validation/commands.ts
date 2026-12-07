import {
  commandSchemas,
  type CommandType,
  type CommandPayloads,
} from "@/shared/contracts/commands";
import { today } from "@/shared/contracts/farm";
import {
  MANAGER_ROLE,
  normalizePermissions,
} from "@/shared/security/permissions";
import { ValidationError } from "@/shared/errors";
import { commandLabels as labels } from "./command-labels";
export function parsePayload<K extends CommandType>(
  type: K,
  payload: Record<string, unknown>,
): CommandPayloads[K];
export function parsePayload(
  type: string,
  payload: Record<string, unknown>,
): CommandPayloads[CommandType];
export function parsePayload(
  type: string,
  payload: Record<string, unknown>,
): CommandPayloads[CommandType] {
  if (!Object.hasOwn(commandSchemas, type))
    throw new ValidationError("Operación desconocida.");
  const result = commandSchemas[type as CommandType].safeParse(payload);
  if (!result.success)
    throw new ValidationError(
      result.error.issues
        .map(
          (i) =>
            (labels[type]?.[String(i.path[0])] || i.path.join(".")) +
            ": valor inválido",
        )
        .join(". "),
    );
  const p = result.data;
  if ("permissions" in p && "role" in p)
    p.permissions =
      p.role === MANAGER_ROLE ? [] : normalizePermissions(p.permissions);
  if ("date" in p && p.date > today())
    throw new ValidationError(
      "No puedes registrar una operación con fecha futura. Usa el calendario para programarla.",
    );
  if ("temperature" in p && p.temperature > 45)
    throw new ValidationError("Verifica la temperatura ingresada.");
  if ("next_date" in p && p.next_date && "date" in p && p.next_date <= p.date)
    throw new ValidationError(
      "La fecha proyectada debe ser posterior al registro.",
    );
  if (type === "treatment" && "lot_id" in p && "animal_id" in p) {
    if (!p.lot_id && !p.animal_id)
      throw new ValidationError("Selecciona un lote o una hembra.");
    if (p.lot_id && p.animal_id)
      throw new ValidationError(
        "Registra la aplicación a un lote o a un animal individual.",
      );
  }
  return p;
}
