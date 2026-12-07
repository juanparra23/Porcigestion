import { teamSchemas } from "@/shared/contracts/commands/team";
import type { z } from "zod";
export const memberStatusDto = teamSchemas.member_status;
export type MemberStatusDto = z.output<typeof memberStatusDto>;
