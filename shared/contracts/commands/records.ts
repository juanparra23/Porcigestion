import { z } from "zod";
export const recordsSchemas = {
  reverse_operation: z.object({
    operation_id: z.uuid(),
    reason: z.string().trim().min(10).max(1000),
    replacement: z.record(z.string(), z.unknown()).optional(),
  }),
};
