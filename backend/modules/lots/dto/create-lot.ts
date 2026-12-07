import { lotsSchemas } from "@/shared/contracts/commands/lots";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createLotDto = lotsSchemas.lot;
export type CreateLotDto = z.output<typeof createLotDto>;
