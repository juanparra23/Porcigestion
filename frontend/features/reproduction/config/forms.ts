import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  date,
  animal,
  field,
  notes,
} from "@/frontend/features/records/config/fields";

export const reproductionForms: Record<string, FormSpec> = {
  heat: {
    title: "Control de celos · reemplazos",
    description:
      "Registro individual de hembras de reemplazo y proyección del siguiente celo.",
    fields: [
      date,
      animal,
      field("heat_number", "Número de celo", {
        type: "number",
        min: 1,
        integer: true,
      }),
      field("next_date", "Fecha proyectada de próximo celo", {
        type: "date",
        optional: true,
      }),
      notes,
    ],
  },
  service: {
    title: "Registrar servicio / monta",
    description:
      "Control productivo y reproductivo. Genera la fecha probable de parto en Calendario PIG.",
    fields: [
      date,
      animal,
      field("male", "Identificación del macho / semen"),
      field("method", "Tipo de servicio", {
        type: "select",
        options: ["Inseminación", "Monta natural"],
      }),
      field("check_date", "Control de gestación", { type: "date" }),
      notes,
    ],
  },
  diagnosis: {
    title: "Control de gestación",
    description: "Registra el resultado del diagnóstico de la hembra.",
    fields: [
      date,
      animal,
      field("result", "Resultado", {
        type: "select",
        options: ["Positivo", "Negativo"],
      }),
      notes,
    ],
  },
  failure: {
    title: "Fallas reproductivas / salida",
    description:
      "Registra repeticiones, abortos, descartes y muerte de reproductores.",
    fields: [
      date,
      animal,
      field("cause", "Causa", {
        type: "select",
        options: [
          "Repetición de celo",
          "Aborto",
          "Vacía",
          "Descarte",
          "Muerte",
        ],
      }),
      field("destination", "Destino / manejo", { optional: true }),
      notes,
    ],
  },
};
