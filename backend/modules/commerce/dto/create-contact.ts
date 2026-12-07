import { commerceSchemas } from "@/shared/contracts/commands/commerce";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createContactDto = commerceSchemas.contact;
export type CreateContactDto = z.output<typeof createContactDto>;
