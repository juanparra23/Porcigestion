import "server-only";
import type { PoolClient } from "pg";
import type {
  ContactRepository,
  Contact,
  SaleRepository,
} from "@/backend/modules/commerce/repository/contracts";
import {
  requireRow,
  insertRow,
} from "@/backend/infrastructure/database/scoped-records";
export function saleRepository(c: PoolClient, farmId: string): SaleRepository {
  return {
    async create(p) {
      const saleId = await insertRow(c, farmId, "sales", {
        number: p.requestId,
        customer_id: p.contactId,
        date: p.date,
        status: "CONFIRMADA",
        destination: p.destination,
        actor_id: p.actorId,
        request_id: p.requestId,
        notes: p.notes || "",
      });
      return insertRow(c, farmId, "sale_lines", {
        sale_id: saleId,
        lot_id: p.lotId,
        quantity: p.quantity,
        total_weight_kg: p.weight,
        price_per_kg: p.price,
      });
    },
  };
}
export function contactRepository(
  c: PoolClient,
  farmId: string,
): ContactRepository {
  return {
    require: (id) => requireRow<Contact>(c, farmId, "contacts", id),
    create: (p) =>
      insertRow(c, farmId, "contacts", {
        name: p.name,
        kind: p.kind,
        phone: p.phone || "",
        document: p.document || "",
      }),
  };
}
