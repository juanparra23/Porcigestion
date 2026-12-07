import { teamSchemas } from "@/shared/contracts/commands/team";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createWorkerDto = teamSchemas.create_worker;
export type CreateWorkerDto = z.output<typeof createWorkerDto>;
