import { calendarSchemas } from "@/shared/contracts/commands/calendar";
import type { z } from "zod";
/** Validated transfer contract; canonical schema is shared with other clients. */
export const completeTaskDto = calendarSchemas.complete_task;
export type CompleteTaskDto = z.output<typeof completeTaskDto>;
