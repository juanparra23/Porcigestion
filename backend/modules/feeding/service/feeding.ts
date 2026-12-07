import type { RecordFeedDto } from "../dto/record-feed";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { BusinessRuleError } from "@/shared/errors";
import { round } from "@/backend/shared/domain/values";
import { loadLot } from "@/backend/modules/lots/public";
import { assertConsumable } from "@/backend/modules/inventory/public";
import { moveStock } from "@/backend/modules/inventory/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function recordFeed(p: RecordFeedDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  if (!lot.current_count)
    throw new BusinessRuleError("El lote no tiene animales disponibles.");
  const product = await ctx.repositories.inventory.require(p.product_id);
  assertConsumable(product, p.date, "feed");
  const amount = round(p.quantity * Number(product.unit_cost));
  await recordEvent(ctx, "feed", { ...p, amount }, p, lot);
  await moveStock(ctx, product, -p.quantity, Number(product.unit_cost));
  await ctx.repositories.lots.addCost(lot.id, "feed", amount);
  return ctx.eventId;
}

export function createFeedingService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    recordFeed: bindOperation("feed", recordFeed, dependencies),
    listFeeding: bindQuery(
      { collection: "events", views: ["feeding"], kinds: ["feed"] },
      queries,
    ),
  };
}
