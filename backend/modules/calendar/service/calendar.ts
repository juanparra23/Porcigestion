import type { CreateTaskDto } from "../dto/create-task";
import type { CompleteTaskDto } from "../dto/complete-task";
import type { CommandExecution } from "@/backend/shared/application/unit-of-work";
import { NotFoundError } from "@/shared/errors";
import { assertActive } from "@/backend/modules/animals/public";
import { loadLot } from "@/backend/modules/lots/public";
import {
  bindOperation,
  type CommandServiceDependencies,
} from "@/backend/shared/services/operation-service";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";

export async function scheduleTask(p: CreateTaskDto, ctx: CommandExecution) {
  if (p.animal_id)
    assertActive(await ctx.repositories.animals.require(p.animal_id));
  if (p.lot_id) await loadLot(ctx, p.lot_id);
  return ctx.repositories.calendar.create({
    ...p,
    animal_id: p.animal_id || null,
    lot_id: p.lot_id || null,
  });
}
export async function completeTask(p: CompleteTaskDto, ctx: CommandExecution) {
  if (!(await ctx.repositories.calendar.complete(p.id)))
    throw new NotFoundError("No se encontró la actividad.");
  return p.id;
}

export function createCalendarService(
  dependencies: CommandServiceDependencies,
  queries: QueryUnitOfWork,
) {
  return {
    createTask: bindOperation("task", scheduleTask, dependencies),
    completeTask: bindOperation("complete_task", completeTask, dependencies),
    listTasks: bindQuery({ collection: "tasks", views: ["calendar"] }, queries),
  };
}
