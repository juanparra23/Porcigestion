import type { Actor } from "@/backend/shared/domain/values";
import type { CommandPayloads, CommandType } from "@/shared/contracts/commands";
import type {
  OperationRequestDto,
  OperationResultDto,
} from "@/shared/contracts/http";
import {
  executeCommand,
  type CommandDependencies,
  type CommandHandlers,
} from "@/backend/shared/services/command.service";
export type CommandServiceDependencies = Omit<CommandDependencies, "handlers">;
export type OperationService<T> = {
  execute(
    actor: Actor,
    input: OperationRequestDto<T>,
  ): Promise<OperationResultDto>;
};
export function bindOperation<K extends CommandType>(
  type: K,
  handler: NonNullable<CommandHandlers[K]>,
  dependencies: CommandServiceDependencies,
): OperationService<CommandPayloads[K]> {
  return {
    execute: (actor, input) =>
      executeCommand(
        actor,
        { ...input, type },
        { ...dependencies, handlers: { [type]: handler } as CommandHandlers },
      ),
  };
}
