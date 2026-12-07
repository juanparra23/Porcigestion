import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  date,
  lot,
  product,
  field,
  notes,
} from "@/frontend/features/records/config/fields";

export const feedingForms: Record<string, FormSpec> = {
  feed: {
    title: "Registrar consumo de alimento",
    description:
      "Descuenta kilogramos de bodega, registra el Kardex y asigna el costo al lote.",
    fields: [
      date,
      lot,
      { ...product, source: "feedProducts" },
      field("quantity", "Concentrado suministrado (kg)", {
        type: "number",
        min: 0.001,
        help: "Convierte los bultos a kg según el peso de su presentación.",
      }),
      notes,
    ],
  },
};
