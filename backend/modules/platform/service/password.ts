import type { PlatformUnitOfWork } from "../repository/contracts";
import type { ResetOwnerPasswordDto } from "../dto/reset-owner-password";
import type { AccountCredentials } from "@/backend/shared/application/accounts";
import { authorizePlatform } from "./platform";
import { NotFoundError } from "@/shared/errors";
export function resetOwnerPassword(
  actorId: string,
  farmId: string,
  input: ResetOwnerPasswordDto,
  dependencies: {
    unitOfWork: PlatformUnitOfWork;
    isPlatformAdmin: (id: string) => boolean;
    credentials: AccountCredentials;
  },
) {
  authorizePlatform(actorId, dependencies.isPlatformAdmin);
  return dependencies.unitOfWork.run(async (repository) => {
    await repository.lock(farmId);
    const ownerId = await repository.owner(farmId);
    if (!ownerId) throw new NotFoundError("La granja no existe.");
    const duplicate = await repository.passwordReset(
      farmId,
      actorId,
      input.requestId,
    );
    if (!duplicate)
      await dependencies.credentials.change(ownerId, input.password);
    return { success: true, duplicate };
  });
}
