import { teamSchemas } from "@/shared/contracts/commands/team";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const assignMemberDto = teamSchemas.member;
export type AssignMemberDto = z.output<typeof assignMemberDto>;
