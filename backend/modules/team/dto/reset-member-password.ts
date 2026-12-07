import { teamSchemas } from "@/shared/contracts/commands/team";
import type { z } from "zod";
export const resetMemberPasswordDto = teamSchemas.reset_member_password;
export type ResetMemberPasswordDto = z.output<typeof resetMemberPasswordDto>;
