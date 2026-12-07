import { commerceSchemas } from "@/shared/contracts/commands/commerce";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createSaleDto = commerceSchemas.sale;
export type CreateSaleDto = z.output<typeof createSaleDto>;
