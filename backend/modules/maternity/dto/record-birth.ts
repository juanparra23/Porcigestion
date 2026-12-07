import { maternitySchemas } from "@/shared/contracts/commands/maternity";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordBirthDto = maternitySchemas.birth;
export type RecordBirthDto = z.output<typeof recordBirthDto>;
