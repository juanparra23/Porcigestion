import { maternitySchemas } from "@/shared/contracts/commands/maternity";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const weanLitterDto = maternitySchemas.weaning;
export type WeanLitterDto = z.output<typeof weanLitterDto>;
