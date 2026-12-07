import { lotsSchemas } from "@/shared/contracts/commands/lots";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordMortalityDto = lotsSchemas.mortality;
export type RecordMortalityDto = z.output<typeof recordMortalityDto>;
