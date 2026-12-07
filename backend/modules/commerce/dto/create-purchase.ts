import { commerceSchemas } from "@/shared/contracts/commands/commerce";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createPurchaseDto = commerceSchemas.purchase;
export type CreatePurchaseDto = z.output<typeof createPurchaseDto>;
