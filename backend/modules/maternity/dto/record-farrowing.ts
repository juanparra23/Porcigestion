import { maternitySchemas } from "@/shared/contracts/commands/maternity";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordFarrowingDto = maternitySchemas.farrowing;
export type RecordFarrowingDto = z.output<typeof recordFarrowingDto>;
