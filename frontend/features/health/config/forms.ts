import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  date,
  lot,
  animal,
  product,
  field,
  notes,
} from "@/frontend/features/records/config/fields";

export const healthForms: Record<string, FormSpec> = {
  treatment: {
    title: "Plan sanitario · aplicación",
    description:
      "Registra una aplicación indicada por el veterinario. Descuenta la cantidad total utilizada de bodega.",
    fields: [
      date,
      { ...lot, optional: true },
      { ...animal, optional: true },
      { ...product, source: "healthProducts" },
      field("quantity", "Cantidad total utilizada (unidad base)", {
        type: "number",
        min: 0.001,
      }),
      field("dose", "Dosis y vía de administración"),
      field("responsible", "Veterinario / responsable"),
      field("next_date", "Próxima aplicación", {
        type: "date",
        optional: true,
      }),
      notes,
    ],
  },
};
