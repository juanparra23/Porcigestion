import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import { field } from "@/frontend/features/records/config/fields";

export const inventoryForms: Record<string, FormSpec> = {
  product: {
    title: "Nuevo producto",
    description:
      "Las existencias se ingresan con una compra para conservar el Kardex.",
    fields: [
      field("name", "Nombre del producto"),
      field("category", "Categoría", {
        type: "select",
        options: [
          "Concentrado",
          "Medicamento",
          "Vacuna",
          "Insumo",
          "Herramienta",
        ],
      }),
      field("unit", "Unidad base de inventario", {
        type: "select",
        options: ["kg", "ml", "dosis", "unidad"],
      }),
      field("minimum", "Existencia mínima", {
        type: "number",
        min: 0,
        value: 0,
      }),
      field("expires_on", "Vencimiento", { type: "date", optional: true }),
    ],
  },
};
