import { z } from "zod";
export const calendarSchemas = {
  task: z.object({
    title: z.string().trim().min(1).max(200),
    kind: z.enum([
      "Vacunación",
      "Tratamiento",
      "Pesaje",
      "Control de gestación",
      "Destete",
      "Parto",
      "Otra",
    ]),
    due_date: z.iso.date(),
    animal_id: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.uuid().optional(),
    ),
    lot_id: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.uuid().optional(),
    ),
  }),
  complete_task: z.object({ id: z.uuid() }),
};
export type CalendarInputs = {
  [K in keyof typeof calendarSchemas]: z.output<(typeof calendarSchemas)[K]>;
};
