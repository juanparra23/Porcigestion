import type { Actor } from "@/backend/shared/domain/values";
import type {
  UnitOfWork,
  CommandExecution,
} from "@/backend/shared/application/unit-of-work";
import type {
  OperationRepository,
  OperationChange,
} from "../repository/operations";
import type { ReverseOperationDto } from "../dto/reverse-operation";
import {
  reversibleActions,
  type ReversibleAction,
  type OperationReview,
} from "@/shared/contracts/operations";
import {
  AuthorizationError,
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from "@/shared/errors";
import { isFarmAdmin } from "@/shared/security/permissions";
import { parsePayload } from "@/shared/validation/commands";

/** A row may change several times within one operation. Compare its final state once. */
function finalChanges(changes: OperationChange[]) {
  const latest = new Map<string, OperationChange>();
  for (const change of changes)
    latest.set(`${change.table_name}:${change.record_id}`, change);
  return [...latest.values()];
}
async function review(
  repository: OperationRepository,
  id: string,
): Promise<OperationReview> {
  const operation = await repository.find(id);
  if (!operation)
    throw new NotFoundError(
      "Este registro es anterior al control de correcciones o no pertenece a tu granja.",
    );
  let blockedReason: string | null = null;
  const changes = await repository.changes(id);
  if (operation.status !== "APPLIED")
    blockedReason = "La operación ya fue anulada.";
  else if (!(reversibleActions as readonly string[]).includes(operation.action))
    blockedReason = "Esta operación de acceso no admite anulación productiva.";
  else if (!changes.length)
    blockedReason = "No hay cambios registrados para revertir.";
  else if (await repository.hasDependents(id, changes))
    blockedReason =
      "Existen operaciones posteriores dependientes. Corrige primero esas operaciones.";
  else
    for (const change of finalChanges(changes)) {
      if (!(await repository.matches(change))) {
        blockedReason =
          "El registro cambió después de esta operación. Revisa primero los movimientos posteriores.";
        break;
      }
    }
  return { operation, reversible: !blockedReason, blockedReason };
}
export function reviewOperation(
  actor: Actor,
  id: string,
  unitOfWork: UnitOfWork,
) {
  return unitOfWork.run(async (scope) => {
    const farm = await scope.access.membership(actor.id);
    if (!farm || !isFarmAdmin(farm.role, farm.owner_id === actor.id))
      throw new AuthorizationError(
        "Solo los administradores pueden revisar correcciones.",
      );
    await scope.access.lock(farm.id);
    const current = await scope.access.membership(actor.id);
    if (
      !current ||
      current.id !== farm.id ||
      !isFarmAdmin(current.role, current.owner_id === actor.id)
    )
      throw new AuthorizationError("Tu acceso cambió.");
    return review(scope.forFarm(farm.id).operations, id);
  });
}
export type ReplaceOperation = (
  action: ReversibleAction,
  payload: Record<string, unknown>,
  ctx: CommandExecution,
) => Promise<string>;
/** Restore exactly the recorded changes, newest first, inside the caller's transaction. */
export async function reverseOperation(
  input: ReverseOperationDto,
  ctx: CommandExecution,
  replace: ReplaceOperation,
) {
  if (!isFarmAdmin(ctx.farm.role, ctx.farm.owner_id === ctx.actor.id))
    throw new AuthorizationError(
      "Solo los administradores pueden corregir registros.",
    );
  if (input.operation_id === ctx.requestId)
    throw new BusinessRuleError("Selecciona una operación anterior.");
  const repository = ctx.repositories.operations;
  const result = await review(repository, input.operation_id);
  if (!result.reversible) throw new ConflictError(result.blockedReason!);
  const changes = await repository.changes(input.operation_id);
  const action = result.operation.action as ReversibleAction;
  const replacement = input.replacement
    ? parsePayload(action, input.replacement)
    : undefined;
  await repository.phase("UNDO");
  for (const change of [...changes].reverse()) await repository.restore(change);
  await repository.reverseDerived(
    input.operation_id,
    ctx.requestId,
    ctx.actor.id,
  );
  await repository.markReversed(
    input.operation_id,
    ctx.requestId,
    input.reason,
  );
  await repository.phase("APPLY");
  if (replacement) {
    const id = await replace(action, replacement, ctx);
    await repository.markReplacement(
      ctx.requestId,
      input.operation_id,
      action,
      replacement,
    );
    return id;
  }
  return input.operation_id;
}
