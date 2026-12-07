import { reproductionSchemas } from "@/shared/contracts/commands/reproduction";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordHeatDto = reproductionSchemas.heat;
export type RecordHeatDto = z.output<typeof recordHeatDto>;
