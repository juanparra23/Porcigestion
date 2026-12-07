import type { ResumenArea } from "@/shared/contracts/lotes";
import { AuthorizationError } from "@/shared/errors";
import { canView } from "@/shared/security/permissions";
import type { Actor } from "@/backend/shared/domain/values";
export interface AreaSummaryRepository {
  membership(
    farmId: string,
    userId: string,
  ): Promise<{ role: string; permissions: string[]; ownerId: string } | null>;
  summaries(farmId: string): Promise<ResumenArea[]>;
}
export async function getAreaSummary(
  context: { usuario: Actor; granjaId: string },
  repository: AreaSummaryRepository,
): Promise<ResumenArea[]> {
  const member = await repository.membership(
    context.granjaId,
    context.usuario.id,
  );
  if (!member) throw new AuthorizationError("No perteneces a esta granja.");
  if (
    !canView(
      member.role,
      "lots",
      member.ownerId === context.usuario.id,
      member.permissions,
    )
  )
    throw new AuthorizationError(
      "No tienes permiso para consultar los lotes de esta granja.",
    );
  return repository.summaries(context.granjaId);
}
