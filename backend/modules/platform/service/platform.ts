import { AuthorizationError, ConflictError } from "@/shared/errors";
import { createFarmDto } from "../dto/create-farm";
import type { AccountCreator } from "@/backend/shared/application/accounts";
import type {
  PlatformFarmResult,
  PlatformSnapshot,
} from "@/shared/contracts/platform";
import type { PlatformUnitOfWork } from "@/backend/modules/platform/repository/contracts";

export type PlatformDependencies = {
  unitOfWork: PlatformUnitOfWork;
  createAccount: AccountCreator;
  isPlatformAdmin: (id: string) => boolean;
  fingerprint: (details: object) => string;
};
export function authorizePlatform(
  actorId: string,
  allowed: (id: string) => boolean,
) {
  if (!allowed(actorId))
    throw new AuthorizationError(
      "Esta sección es exclusiva del administrador de PorciGestión.",
    );
}
export async function provisionFarm(
  actor: { id: string },
  command: unknown,
  deps: PlatformDependencies,
): Promise<PlatformFarmResult> {
  authorizePlatform(actor.id, deps.isPlatformAdmin);
  const { requestId, payload } = createFarmDto.parse(command);
  const { password, ...details } = payload;
  const farmId = requestId,
    fingerprint = deps.fingerprint(details);
  return deps.unitOfWork.run(async (repository) => {
    await repository.lock(`platform-request:${farmId}`);
    await repository.lock(`platform-owner:${payload.owner_email}`);
    const previous = await repository.priorCreation(farmId);
    if (previous) {
      if (
        previous.actor_id !== actor.id ||
        previous.details.fingerprint !== fingerprint
      )
        throw new ConflictError(
          "Este identificador ya corresponde a otra solicitud de creación.",
        );
      return { id: farmId, duplicate: true };
    }
    if (await repository.exists(farmId))
      throw new ConflictError(
        "Este identificador ya corresponde a una granja existente.",
      );
    const existing = await repository.findByEmail(payload.owner_email);
    let ownerId: string;
    if (existing) {
      const marker = existing.provision;
      if (
        marker?.purpose !== "farm_owner" ||
        marker.farm_id !== farmId ||
        marker.owner_id !== actor.id ||
        marker.request_id !== requestId ||
        marker.fingerprint !== fingerprint
      )
        throw new ConflictError(
          "Este correo ya tiene una cuenta. Usa un correo diferente para el nuevo dueño; no se modificó la cuenta existente.",
        );
      ownerId = existing.id;
    } else
      ownerId = await deps.createAccount({
        name: payload.owner_name,
        email: payload.owner_email,
        password,
        farmId,
        ownerId: actor.id,
        requestId,
        purpose: "farm_owner",
        fingerprint,
      });
    if (await repository.hasMembership(ownerId))
      throw new ConflictError("La cuenta del dueño ya pertenece a una granja.");
    await repository.createFarm({
      id: farmId,
      name: payload.name,
      ownerId,
      gestationDays: payload.gestation_days,
    });
    await repository.assignOwner(farmId, ownerId, payload.owner_email);
    await repository.audit(farmId, actor.id, {
      ...details,
      owner_id: ownerId,
      request_id: requestId,
      fingerprint,
    });
    return { id: farmId, duplicate: false };
  });
}
export async function listPlatformFarms(
  actor: { id: string },
  deps: Pick<PlatformDependencies, "unitOfWork" | "isPlatformAdmin">,
): Promise<PlatformSnapshot> {
  authorizePlatform(actor.id, deps.isPlatformAdmin);
  return deps.unitOfWork.run(async (repository) => ({
    farms: await repository.list(),
  }));
}
