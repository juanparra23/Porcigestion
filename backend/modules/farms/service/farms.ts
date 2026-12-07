import type { Actor } from "@/backend/shared/domain/values";
import type { UnitOfWork } from "@/backend/shared/application/unit-of-work";
import type { Snapshot } from "@/shared/contracts/farm";
import { isFarmAdmin } from "@/shared/security/permissions";

export function createFarmsService(unitOfWork: UnitOfWork) {
  return {
    current: (actor: Actor) =>
      unitOfWork.run(async (scope) => {
        const member = await scope.access.membership(actor.id);
        if (!member) return { farm: null };
        const isOwner = member.owner_id === actor.id;
        const farm: Snapshot["farm"] = {
          id: member.id,
          name: member.name,
          gestation_days: member.gestation_days,
          role: member.role,
          owner_id: member.owner_id,
          permissions: member.permissions,
          is_owner: isOwner,
          is_admin: isFarmAdmin(member.role, isOwner),
        };
        return { farm };
      }),
  };
}
