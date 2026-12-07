import type { z } from "zod";
import { recordsSchemas } from "@/shared/contracts/commands/records";
export const reverseOperationDto = recordsSchemas.reverse_operation;
export type ReverseOperationDto = z.output<typeof reverseOperationDto>;
