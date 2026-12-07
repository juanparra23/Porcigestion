import type { CreateProductDto } from "../dto/create-product";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import type { Product } from "@/backend/modules/inventory/repository/contracts";
import { stockBalance } from "@/backend/modules/inventory/domain/rules";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function registerProduct(
  p: CreateProductDto,
  ctx: CommandExecution,
) {
  return ctx.repositories.inventory.create(p);
}
export async function moveStock(
  ctx: CommandExecution,
  product: Product,
  quantity: number,
  cost: number,
) {
  const balance = stockBalance(product, quantity);
  await ctx.repositories.inventory.updateBalance(product.id, balance, cost);
  await ctx.repositories.inventory.recordMovement({
    product_id: product.id,
    event_id: ctx.eventId,
    quantity,
    balance,
    unit_cost: cost,
  });
}

export function createInventoryService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    createProduct: bindOperation("product", registerProduct, dependencies),
    listProducts: bindQuery(
      { collection: "products", views: ["inventory"] },
      queries,
    ),
    listMovements: bindQuery(
      { collection: "stock_movements", views: ["inventory"] },
      queries,
    ),
  };
}
