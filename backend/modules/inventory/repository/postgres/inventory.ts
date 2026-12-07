import "server-only";
import type { PoolClient } from "pg";
import type {
  InventoryRepository,
  Product,
} from "@/backend/modules/inventory/repository/contracts";
import {
  requireRow,
  insertRow,
} from "@/backend/infrastructure/database/scoped-records";
export function inventoryRepository(
  c: PoolClient,
  farmId: string,
): InventoryRepository {
  return {
    require: (id) => requireRow<Product>(c, farmId, "products", id),
    create: (p) =>
      insertRow(c, farmId, "products", {
        name: p.name,
        category: p.category,
        unit: p.unit,
        minimum: p.minimum,
        expires_on: p.expires_on || null,
      }),
    async updateBalance(id, balance, cost) {
      await c.query(
        "update porcigestion.products set stock=$1,unit_cost=$2 where id=$3 and farm_id=$4",
        [balance, cost, id, farmId],
      );
    },
    async recordMovement(input) {
      await insertRow(c, farmId, "stock_movements", input);
    },
  };
}
