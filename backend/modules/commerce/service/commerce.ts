import type { CreateContactDto } from "../dto/create-contact";
import type { CreatePurchaseDto } from "../dto/create-purchase";
import type { CreateSaleDto } from "../dto/create-sale";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { BusinessRuleError, ConflictError } from "@/shared/errors";
import { round } from "@/backend/shared/domain/values";
import { weightedCost } from "@/backend/modules/inventory/public";
import { moveStock } from "@/backend/modules/inventory/public";
import { createLedger } from "@/backend/modules/finance/public";
import { loadLot } from "@/backend/modules/lots/public";
import { assertLotExit } from "@/backend/modules/lots/public";
import { recordEvent } from "@/backend/modules/records/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function registerContact(
  p: CreateContactDto,
  ctx: CommandExecution,
) {
  return ctx.repositories.contacts.create(p);
}
export async function registerPurchase(
  p: CreatePurchaseDto,
  ctx: CommandExecution,
) {
  const contact = await ctx.repositories.contacts.require(p.contact_id);
  if (contact.kind !== "Proveedor")
    throw new BusinessRuleError("Selecciona un proveedor.");
  if (
    await ctx.repositories.events.duplicatePurchase(
      p.invoice,
      p.contact_id,
      ctx.eventId,
    )
  )
    throw new ConflictError(
      "Esta factura ya fue registrada para ese proveedor.",
    );
  if (new Set(p.lines.map((line) => line.product_id)).size !== p.lines.length)
    throw new BusinessRuleError("Agrupa cada producto en una sola línea.");
  const amount = round(
    p.lines.reduce((sum, line) => sum + line.quantity * line.unit_cost, 0),
  );
  await recordEvent(ctx, "purchase", { ...p, amount }, p);
  for (const line of [...p.lines].sort((a, b) =>
    a.product_id.localeCompare(b.product_id),
  )) {
    const product = await ctx.repositories.inventory.require(line.product_id);
    await moveStock(
      ctx,
      product,
      line.quantity,
      weightedCost(product, line.quantity, line.unit_cost),
    );
  }
  await createLedger(ctx, p, "Egreso", "Compra de inventario", amount);
  return ctx.eventId;
}
export async function registerSale(p: CreateSaleDto, ctx: CommandExecution) {
  const lot = await loadLot(ctx, p.lot_id, p.date);
  assertLotExit(lot, p.quantity, p.weight);
  const contact = await ctx.repositories.contacts.require(p.contact_id);
  if (contact.kind !== "Cliente")
    throw new BusinessRuleError("Selecciona un cliente.");
  const amount = round(p.weight * p.unit_price);
  await recordEvent(ctx, "sale", { ...p, amount }, p, lot);
  await ctx.repositories.lots.takeOut(
    lot.id,
    lot.current_count - p.quantity,
    p.weight,
    amount,
  );
  await createLedger(ctx, p, "Ingreso", "Venta de animales", amount);
  const saleLineId = await ctx.repositories.sales.create({
    lotId: lot.id,
    contactId: p.contact_id,
    date: p.date,
    quantity: p.quantity,
    weight: p.weight,
    price: p.unit_price,
    destination: p.destination,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
    notes: p.notes,
  });
  await ctx.repositories.lots.recordMovement({
    type: "VENTA",
    date: p.date,
    source: lot.id,
    quantity: p.quantity,
    weight: p.weight,
    actorId: ctx.actor.id,
    requestId: ctx.requestId,
    saleLineId,
  });
  return ctx.eventId;
}

export function createCommerceService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    createContact: bindOperation("contact", registerContact, dependencies),
    createPurchase: bindOperation("purchase", registerPurchase, dependencies),
    createSale: bindOperation("sale", registerSale, dependencies),
    listContacts: bindQuery(
      { collection: "contacts", views: ["purchases", "sales", "finance"] },
      queries,
    ),
    listPurchases: bindQuery(
      { collection: "events", views: ["purchases"], kinds: ["purchase"] },
      queries,
    ),
    listSales: bindQuery(
      { collection: "events", views: ["sales"], kinds: ["sale"] },
      queries,
    ),
  };
}
