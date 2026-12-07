import { lotsSchemas } from "@/shared/contracts/commands/lots";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createCorralDto = lotsSchemas.corral;
export type CreateCorralDto = z.output<typeof createCorralDto>;
