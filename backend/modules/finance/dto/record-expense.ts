import { financeSchemas } from "@/shared/contracts/commands/finance";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordExpenseDto = financeSchemas.expense;
export type RecordExpenseDto = z.output<typeof recordExpenseDto>;
