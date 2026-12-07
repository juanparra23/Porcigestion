import { calendarSchemas } from "@/shared/contracts/commands/calendar";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const createTaskDto = calendarSchemas.task;
export type CreateTaskDto = z.output<typeof createTaskDto>;
