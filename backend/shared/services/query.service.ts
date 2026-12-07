import type { Actor } from "@/backend/shared/domain/values";
import type { Row } from "@/shared/contracts/farm";
import {
  pageQuerySchema,
  type PageQueryDto,
  type PageResultDto,
} from "@/shared/contracts/http";
import type { FarmAccessRepository } from "@/backend/modules/farms/public";
import { canView } from "@/shared/security/permissions";
import { AuthorizationError } from "@/shared/errors";
export type ReadCollection =
  | "areas"
  | "operations"
  | "animals"
  | "lots"
  | "corrals"
  | "products"
  | "contacts"
  | "ledger"
  | "tasks"
  | "events"
  | "stock_movements"
  | "members"
  | "audits";
export type FeatureQuery = {
  collection: ReadCollection;
  views: readonly string[];
  kinds?: readonly string[];
  adminOnly?: boolean;
};
export interface FeatureReadRepository {
  page(
    actorId: string,
    farmId: string,
    definition: FeatureQuery,
    query: PageQueryDto,
  ): Promise<PageResultDto<Row>>;
}
export interface QueryUnitOfWork {
  run<T>(
    work: (scope: {
      access: FarmAccessRepository;
      records: FeatureReadRepository;
    }) => Promise<T>,
  ): Promise<T>;
}
export function bindQuery(
  definition: FeatureQuery,
  unitOfWork: QueryUnitOfWork,
) {
  return (actor: Actor, query: PageQueryDto) => {
    const validatedQuery = pageQuerySchema.parse(query);
    return unitOfWork.run(async (scope) => {
      const farm = await scope.access.membership(actor.id);
      if (!farm)
        throw new AuthorizationError(
          "El administrador debe asignarte acceso a una granja.",
        );
      const owner = farm.owner_id === actor.id;
      const views = definition.adminOnly
        ? ["administration"]
        : definition.views;
      if (
        !views.some((view) => canView(farm.role, view, owner, farm.permissions))
      )
        throw new AuthorizationError(
          "No tienes permiso para consultar esta información.",
        );
      return scope.records.page(actor.id, farm.id, definition, validatedQuery);
    });
  };
}
