import "server-only";
import { credentials } from "@/backend/modules/auth/repository/supabase/credentials";
import { changePassword } from "@/backend/modules/auth/service/password";
import type { ChangePassword } from "@/shared/contracts/auth";
import type { Actor } from "@/backend/shared/domain/values";
export const changeOwnPassword = (actor: Actor, input: ChangePassword) =>
  changePassword(actor, input, credentials);
