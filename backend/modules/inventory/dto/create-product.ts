import { inventorySchemas } from "@/shared/contracts/commands/inventory";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createProductDto = inventorySchemas.product;
export type CreateProductDto = z.output<typeof createProductDto>;
