import { financeSchemas } from "@/shared/contracts/commands/finance";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordPaymentDto = financeSchemas.payment;
export type RecordPaymentDto = z.output<typeof recordPaymentDto>;
