import type { Command } from "@/shared/contracts/farm";
import type { CommandPayloads, CommandType } from "@/shared/contracts/commands";
import { parsePayload } from "@/shared/validation/commands";
import { canWrite, isFarmAdmin } from "@/shared/security/permissions";
import { AuthorizationError, BusinessRuleError } from "@/shared/errors";
import type { Actor } from "@/backend/shared/domain/values";
import type {
  AccountCreator,
  AccountCredentials,
} from "@/backend/shared/application/accounts";
import type {
  CommandExecution,
  FarmRepositories,
  UnitOfWork,
} from "@/backend/shared/application/unit-of-work";
export type CommandHandlers = {
  [K in CommandType]?: (
    payload: CommandPayloads[K],
    ctx: CommandExecution,
  ) => Promise<string>;
};
export type CommandDependencies = {
  unitOfWork: UnitOfWork;
  handlers: CommandHandlers;
  createAccount: AccountCreator;
  credentials: AccountCredentials;
  newId: () => string;
};
function auditPayload(payload: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(payload)
      .filter(
        ([key]) =>
          ![
            "password",
            "current_password",
            "confirm_password",
            "token",
            "secret",
          ].includes(key),
      )
      .map(([key, value]) => [
        key,
        value && typeof value === "object" && !Array.isArray(value)
          ? auditPayload(value)
          : value,
      ]),
  );
}
export function invoke<K extends CommandType>(
  handlers: CommandHandlers,
  type: K,
  payload: CommandPayloads[K],
  ctx: CommandExecution,
) {
  const handler = handlers[type];
  if (!handler)
    throw new BusinessRuleError("Operación no disponible en este servicio.");
  return handler(payload, ctx);
}
export async function assertChronology(
  payload:
    | CommandPayloads[CommandType]
    | { date: string; lot_id?: string; animal_id?: string },
  repositories: FarmRepositories,
) {
  // One chronological policy for all recorded operations; repositories remain farm-scoped.
  if ("date" in payload && ("lot_id" in payload || "animal_id" in payload)) {
    const lotId = "lot_id" in payload ? payload.lot_id : undefined,
      animalId = "animal_id" in payload ? payload.animal_id : undefined;
    if (lotId || animalId) {
      const last = await repositories.events.latestDate(lotId, animalId);
      if (last && payload.date < last)
        throw new BusinessRuleError(
          "Ingresa los movimientos en orden de fecha. Ya existe un registro posterior para este lote o animal.",
        );
    }
  }
}
export async function executeCommand(
  actor: Actor,
  command: Command,
  deps: CommandDependencies,
): Promise<{ id?: string; duplicate?: boolean }> {
  return deps.unitOfWork.run(async (session) => {
    if (command.type === "create_farm")
      throw new AuthorizationError(
        "Las cuentas de trabajadores no pueden crear granjas ni convertirse en administradores. El dueño debe asignar el acceso.",
      );
    const membership = await session.access.membership(actor.id);
    if (!membership)
      throw new AuthorizationError(
        "El administrador debe asignarte acceso a una granja antes de registrar operaciones.",
      );
    if (
      ["member", "create_worker"].includes(command.type) &&
      !isFarmAdmin(membership.role, membership.owner_id === actor.id)
    )
      throw new AuthorizationError(
        "Solo los administradores pueden administrar el equipo.",
      );
    if (
      !canWrite(
        membership.role,
        command.type,
        membership.owner_id === actor.id,
        membership.permissions,
      )
    )
      throw new AuthorizationError(
        "Tu rol no tiene permiso para esta operación.",
      );
    await session.access.lock(membership.id);
    const farm = await session.access.membership(actor.id);
    if (
      !farm ||
      farm.id !== membership.id ||
      !canWrite(
        farm.role,
        command.type,
        farm.owner_id === actor.id,
        farm.permissions,
      )
    )
      throw new AuthorizationError("Tu permiso cambió. Actualiza la sesión.");
    const repositories = session.forFarm(farm.id);
    if (await repositories.audits.hasRequest(command.requestId))
      return { duplicate: true };
    const payload = parsePayload(command.type, command.payload);
    await repositories.operations.begin(
      actor.id,
      command.requestId,
      command.type,
      auditPayload(payload),
    );
    await assertChronology(payload, repositories);
    const ctx: CommandExecution = {
      actor,
      farm,
      requestId: command.requestId,
      eventId: deps.newId(),
      repositories,
      accounts: session.accounts,
      createAccount: deps.createAccount,
      credentials: deps.credentials,
    };
    const id = await invoke(
      deps.handlers,
      command.type as CommandType,
      payload,
      ctx,
    );
    await repositories.audits.record(actor.id, command.type, id, {
      ...auditPayload(payload),
      request_id: command.requestId,
    });
    await repositories.operations.complete(command.requestId, id);
    return { id };
  });
}
