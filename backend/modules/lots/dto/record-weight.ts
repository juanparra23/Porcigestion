import { lotsSchemas } from "@/shared/contracts/commands/lots";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordWeightDto = lotsSchemas.weight;
export type RecordWeightDto = z.output<typeof recordWeightDto>;
