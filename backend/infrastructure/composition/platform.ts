import "server-only";
import { createHash } from "node:crypto";
import { transaction } from "@/backend/infrastructure/database/postgres";
import { isPlatformAdmin } from "@/backend/infrastructure/auth/platform-access";
import { createConfirmedAccount } from "@/backend/infrastructure/auth/supabase-accounts";
import type { AccountCreator } from "@/backend/shared/application/accounts";
import { platformRepository } from "@/backend/modules/platform/repository/postgres/platform";
import {
  provisionFarm,
  listPlatformFarms,
  authorizePlatform,
} from "@/backend/modules/platform/service/platform";
import type { PlatformUnitOfWork } from "@/backend/modules/platform/repository/contracts";
import { auditRepository } from "@/backend/modules/records/repository/postgres/record";
import { resetOwnerPassword } from "@/backend/modules/platform/service/password";
import type { ResetOwnerPasswordDto } from "@/backend/modules/platform/dto/reset-owner-password";
import { credentials } from "@/backend/modules/auth/repository/supabase/credentials";
export const resetPlatformOwnerPassword = (
  actorId: string,
  farmId: string,
  input: ResetOwnerPasswordDto,
) =>
  resetOwnerPassword(actorId, farmId, input, {
    unitOfWork,
    isPlatformAdmin,
    credentials,
  });
const unitOfWork: PlatformUnitOfWork = {
  run: (work) =>
    transaction((c) =>
      work(platformRepository(c, (farmId) => auditRepository(c, farmId))),
    ),
};
const dependencies = {
  unitOfWork,
  isPlatformAdmin,
  createAccount: createConfirmedAccount,
  fingerprint: (details: object) =>
    createHash("sha256").update(JSON.stringify(details)).digest("hex"),
};
export function createPlatformFarm(
  actor: { id: string },
  command: unknown,
  createAccount: AccountCreator = dependencies.createAccount,
) {
  return provisionFarm(actor, command, { ...dependencies, createAccount });
}
export function platformSnapshot(actor: { id: string }) {
  return listPlatformFarms(actor, dependencies);
}
export function requirePlatformAdmin(id: string) {
  authorizePlatform(id, isPlatformAdmin);
}
