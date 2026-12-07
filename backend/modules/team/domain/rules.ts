import { AuthorizationError, BusinessRuleError } from "@/shared/errors";
import { MANAGER_ROLE } from "@/shared/security/permissions";
export function assertMayAssignRole(
  actorId: string,
  ownerId: string,
  role: string,
  targetRole?: string,
) {
  if (
    (role === MANAGER_ROLE || targetRole === MANAGER_ROLE) &&
    actorId !== ownerId
  )
    throw new AuthorizationError(
      "Solo el dueño puede modificar el acceso del administrador de la granja.",
    );
}
export function assertEditableMember(
  actorId: string,
  ownerId: string,
  targetId: string,
) {
  if (targetId === actorId || targetId === ownerId)
    throw new BusinessRuleError(
      "No puedes cambiar el rol del propietario ni tu propio rol.",
    );
}
