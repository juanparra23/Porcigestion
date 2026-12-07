import type { Actor } from "@/backend/shared/domain/values";
import type { UnitOfWork } from "@/backend/shared/application/unit-of-work";
import type { Snapshot } from "@/shared/contracts/farm";

export function getWorkspace(
  actor: Actor,
  dependencies: {
    unitOfWork: UnitOfWork;
    isPlatformAdmin: (id: string) => boolean;
  },
): Promise<Snapshot> {
  return dependencies.unitOfWork.run((scope) =>
    scope.snapshot(actor, dependencies.isPlatformAdmin(actor.id)),
  );
}
