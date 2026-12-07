import type { Numeric } from "@/backend/shared/domain/values";
import type { InventoryInputs } from "@/shared/contracts/commands/inventory";
export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  stock: Numeric;
  unit_cost: Numeric;
  expires_on: string | Date | null;
};
export interface InventoryRepository {
  require(id: string): Promise<Product>;
  create(input: InventoryInputs["product"]): Promise<string>;
  updateBalance(id: string, balance: number, cost: number): Promise<void>;
  recordMovement(input: {
    product_id: string;
    event_id: string;
    quantity: number;
    balance: number;
    unit_cost: number;
  }): Promise<void>;
}
