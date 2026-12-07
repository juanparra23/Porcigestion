import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
  resourceOperationController,
} from "@/backend/shared/presentation/operation-controller";
import { createTaskDto } from "../dto/create-task";
import { completeTaskDto } from "../dto/complete-task";
export const createTask = operationController(
  createTaskDto,
  services.calendar.createTask,
  identity,
);
export const completeTask = resourceOperationController(
  completeTaskDto,
  services.calendar.completeTask,
  identity,
);
export const listTasks = listController(services.calendar.listTasks, identity);
