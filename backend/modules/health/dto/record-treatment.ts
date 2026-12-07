import { healthSchemas } from "@/shared/contracts/commands/health";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordTreatmentDto = healthSchemas.treatment;
export type RecordTreatmentDto = z.output<typeof recordTreatmentDto>;
