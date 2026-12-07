import { maternitySchemas } from "@/shared/contracts/commands/maternity";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const adoptPigletsDto = maternitySchemas.adoption;
export type AdoptPigletsDto = z.output<typeof adoptPigletsDto>;
