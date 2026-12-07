import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import { field, animal, lot } from "@/frontend/features/records/config/fields";

export const calendarForms: Record<string, FormSpec> = {
  task: {
    title: "Nueva actividad · Calendario PIG",
    description: "Programa controles, vacunas, pesajes y tareas del equipo.",
    fields: [
      field("title", "Actividad"),
      field("kind", "Tipo", {
        type: "select",
        options: [
          "Vacunación",
          "Tratamiento",
          "Pesaje",
          "Control de gestación",
          "Destete",
          "Parto",
          "Otra",
        ],
      }),
      field("due_date", "Fecha programada", { type: "date" }),
      { ...animal, optional: true },
      { ...lot, optional: true },
    ],
  },
};
