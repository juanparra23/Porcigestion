import "server-only";
import { randomUUID } from "node:crypto";
import { pgUnitOfWork } from "@/backend/infrastructure/database/unit-of-work";
import { createConfirmedAccount } from "@/backend/infrastructure/auth/supabase-accounts";
import { credentials } from "@/backend/modules/auth/repository/supabase/credentials";
import type { CommandServiceDependencies } from "@/backend/shared/services/operation-service";

export const commandDependencies: CommandServiceDependencies = {
  unitOfWork: pgUnitOfWork,
  createAccount: createConfirmedAccount,
  credentials,
  newId: randomUUID,
};
