import type { AssignMemberDto } from "../dto/assign-member";
import type { MemberStatusDto } from "../dto/member-status";
import type { ResetMemberPasswordDto } from "../dto/reset-member-password";
import type { CreateWorkerDto } from "../dto/create-worker";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import {
  BusinessRuleError,
  AuthorizationError,
  ConflictError,
  InfrastructureError,
} from "@/shared/errors";
import {
  MANAGER_ROLE,
  normalizePermissions,
  isFarmAdmin,
} from "@/shared/security/permissions";
import {
  assertMayAssignRole,
  assertEditableMember,
} from "@/backend/modules/team/domain/rules";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";
async function editableRole(userId: string, ctx: CommandExecution) {
  if (!isFarmAdmin(ctx.farm.role, ctx.farm.owner_id === ctx.actor.id))
    throw new AuthorizationError(
      "Solo los administradores pueden gestionar este acceso.",
    );
  assertEditableMember(ctx.actor.id, ctx.farm.owner_id, userId);
  const role = await ctx.repositories.team.roleOf(userId);
  if (!role)
    throw new BusinessRuleError("El trabajador no pertenece a tu granja.");
  assertMayAssignRole(ctx.actor.id, ctx.farm.owner_id, role, role);
  return role;
}
export async function setMemberStatus(
  p: MemberStatusDto,
  ctx: CommandExecution,
) {
  const role = await editableRole(p.user_id, ctx);
  if (p.active && (await ctx.repositories.team.hasOtherFarm(p.user_id)))
    throw new ConflictError("La cuenta está activa en otra granja.");
  if (
    p.active &&
    role === MANAGER_ROLE &&
    (await ctx.repositories.team.hasManager(p.user_id))
  )
    throw new ConflictError("Ya existe otro administrador activo.");
  return ctx.repositories.team.setActive(p.user_id, p.active);
}
export async function resetMemberPassword(
  p: ResetMemberPasswordDto,
  ctx: CommandExecution,
) {
  await editableRole(p.user_id, ctx);
  await ctx.credentials.change(p.user_id, p.password);
  return p.user_id;
}

export async function assignMember(p: AssignMemberDto, ctx: CommandExecution) {
  const account = await ctx.accounts.findByEmail(p.email);
  if (!account)
    throw new BusinessRuleError(
      "Este correo aún no tiene una cuenta. Usa Crear trabajador para darlo de alta.",
    );
  assertEditableMember(ctx.actor.id, ctx.farm.owner_id, account.id);
  if (await ctx.repositories.team.hasOtherFarm(account.id))
    throw new ConflictError("Esta cuenta ya tiene acceso a otra granja.");
  assertMayAssignRole(
    ctx.actor.id,
    ctx.farm.owner_id,
    p.role,
    await ctx.repositories.team.roleOf(account.id),
  );
  if (
    p.role === MANAGER_ROLE &&
    (await ctx.repositories.team.hasManager(account.id))
  )
    throw new ConflictError("La granja ya tiene un administrador adicional.");
  const id = await ctx.repositories.team.save(
    {
      userId: account.id,
      email: p.email,
      role: p.role,
      permissions: normalizePermissions(p.permissions),
    },
    true,
  );
  if (!id)
    throw new InfrastructureError(
      "No se pudo confirmar la asignación del trabajador.",
    );
  return id;
}
export async function createWorker(p: CreateWorkerDto, ctx: CommandExecution) {
  assertMayAssignRole(ctx.actor.id, ctx.farm.owner_id, p.role);
  if (p.role === MANAGER_ROLE && (await ctx.repositories.team.hasManager()))
    throw new ConflictError(
      "La granja ya tiene un administrador adicional. El dueño debe cambiar primero su asignación.",
    );
  const email = p.email.toLowerCase(),
    existing = await ctx.accounts.findByEmail(email);
  let userId: string;
  if (existing) {
    if (
      existing.provision?.farm_id !== ctx.farm.id ||
      existing.provision?.owner_id !== ctx.farm.owner_id ||
      existing.provision?.request_id !== ctx.requestId ||
      existing.provision?.purpose === "farm_owner"
    )
      throw new ConflictError(
        "Este correo ya tiene una cuenta. Usa Agregar usuario existente; no se modificó su contraseña.",
      );
    userId = existing.id;
  } else
    userId = await ctx.createAccount({
      name: p.name,
      email,
      password: p.password,
      farmId: ctx.farm.id,
      ownerId: ctx.farm.owner_id,
      requestId: ctx.requestId,
    });
  if (await ctx.repositories.team.hasOtherFarm(userId))
    throw new ConflictError("La cuenta ya pertenece a otra granja.");
  const id = await ctx.repositories.team.save(
    {
      userId,
      email,
      role: p.role,
      permissions: normalizePermissions(p.permissions),
    },
    false,
  );
  if (!id)
    throw new InfrastructureError(
      "La cuenta se creó, pero falta asignarla a la granja. Reintenta este registro.",
    );
  return id;
}

export function createTeamService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    setMemberStatus: bindOperation(
      "member_status",
      setMemberStatus,
      dependencies,
    ),
    resetMemberPassword: bindOperation(
      "reset_member_password",
      resetMemberPassword,
      dependencies,
    ),
    assignMember: bindOperation("member", assignMember, dependencies),
    createWorker: bindOperation("create_worker", createWorker, dependencies),
    listMembers: bindQuery(
      { collection: "members", views: ["administration"] },
      queries,
    ),
  };
}
