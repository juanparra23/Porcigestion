import type { Actor } from "@/backend/shared/domain/values";
import type { AccountCredentials } from "../repository/credentials";
import type { ChangePasswordDto } from "../dto/change-password";
/** Reauthenticate before changing the current account; no email is sent. */
export async function changePassword(
  actor: Actor,
  input: ChangePasswordDto,
  accounts: AccountCredentials,
) {
  await accounts.verify(actor.email, input.current_password);
  await accounts.change(actor.id, input.password);
  return { success: true };
}
