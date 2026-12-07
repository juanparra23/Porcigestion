import { reproductionSchemas } from "@/shared/contracts/commands/reproduction";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const recordServiceDto = reproductionSchemas.service;
export type RecordServiceDto = z.output<typeof recordServiceDto>;
