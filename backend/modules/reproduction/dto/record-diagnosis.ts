import { reproductionSchemas } from "@/shared/contracts/commands/reproduction";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordDiagnosisDto = reproductionSchemas.diagnosis;
export type RecordDiagnosisDto = z.output<typeof recordDiagnosisDto>;
