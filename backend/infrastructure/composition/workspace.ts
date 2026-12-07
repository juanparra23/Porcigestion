import "server-only";
import type { Actor } from "@/backend/shared/domain/values";
import type { Command } from "@/shared/contracts/farm";
import type {
  AccountCreator,
  AccountCredentials,
} from "@/backend/shared/application/accounts";
import { executeCommand } from "@/backend/shared/services/command.service";
import { getWorkspace } from "@/backend/modules/workspace/service/workspace";
import { pgUnitOfWork } from "@/backend/infrastructure/database/unit-of-work";
import { isPlatformAdmin } from "@/backend/infrastructure/auth/platform-access";
import { commandHandlers } from "./command-handlers";
import { commandDependencies } from "./dependencies";
export function execute(
  user: Actor,
  command: Command,
  overrides: {
    createAccount?: AccountCreator;
    credentials?: AccountCredentials;
  } = {},
) {
  return executeCommand(user, command, {
    ...commandDependencies,
    handlers: commandHandlers,
    ...overrides,
  });
}
export function snapshot(user: Actor) {
  return getWorkspace(user, { unitOfWork: pgUnitOfWork, isPlatformAdmin });
}
