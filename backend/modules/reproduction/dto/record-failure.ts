import { reproductionSchemas } from "@/shared/contracts/commands/reproduction";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordFailureDto = reproductionSchemas.failure;
export type RecordFailureDto = z.output<typeof recordFailureDto>;
