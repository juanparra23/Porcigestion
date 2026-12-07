import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import type { CommandHandlers } from "@/backend/shared/services/command.service";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import { reviewOperation } from "./reversal";
import type { NewEvent } from "@/backend/modules/records/repository/contracts";
import { assertFinancialLimit } from "@/backend/modules/records/domain/rules";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export function createRecordsService(
  queries: QueryUnitOfWork,
  dependencies: CommandServiceDependencies,
  reversal: NonNullable<CommandHandlers["reverse_operation"]>,
) {
  return {
    reverseOperation: bindOperation(
      "reverse_operation",
      reversal,
      dependencies,
    ),
    reviewOperation: (actor: { id: string; email: string }, id: string) =>
      reviewOperation(actor, id, dependencies.unitOfWork),
    listOperations: bindQuery(
      { collection: "operations", views: ["administration"], adminOnly: true },
      queries,
    ),
    listEvents: bindQuery(
      { collection: "events", views: ["reports"] },
      queries,
    ),
    listAudits: bindQuery(
      { collection: "audits", views: ["administration"], adminOnly: true },
      queries,
    ),
  };
}
export async function recordEvent(
  ctx: CommandExecution,
  kind: string,
  payload: {
    date: string;
    lot_id?: string;
    animal_id?: string;
    product_id?: string;
    quantity?: number;
    weight?: number;
    amount?: number;
    notes?: string;
  },
  details: object = payload,
  location: { stage?: string | null; corral_id?: string | null } = {},
) {
  assertFinancialLimit(payload.amount || 0);
  const event: NewEvent = {
    id: ctx.eventId,
    kind,
    date: payload.date,
    animal_id: payload.animal_id || null,
    lot_id: payload.lot_id || null,
    product_id: payload.product_id || null,
    quantity: payload.quantity || 0,
    weight: payload.weight || 0,
    amount: payload.amount || 0,
    notes: payload.notes || "",
    details: {
      ...details,
      stage_at_event: location.stage || null,
      corral_at_event: location.corral_id || null,
    },
    actor_id: ctx.actor.id,
    request_id: ctx.requestId,
  };
  return ctx.repositories.events.create(event);
}
