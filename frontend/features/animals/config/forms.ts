import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import { field, corral } from "@/frontend/features/records/config/fields";

export const animalsForms: Record<string, FormSpec> = {
  animal: {
    title: "Registrar animal",
    description:
      "Registro individual de hembras de reemplazo y reproductores. Los animales de engorde se contabilizan en lotes.",
    fields: [
      field("tag", "Identidad / chapeta"),
      field("sex", "Sexo", { type: "select", options: ["Hembra", "Macho"] }),
      field("breed", "Raza / línea genética"),
      field("category", "Categoría", {
        type: "select",
        options: [
          "Hembra de reemplazo",
          "Hembra reproductora",
          "Macho reproductor",
        ],
      }),
      corral,
      field("born_on", "Fecha de nacimiento", { type: "date", optional: true }),
      field("parity", "Número de partos previos", {
        type: "number",
        min: 0,
        integer: true,
        value: 0,
      }),
    ],
  },
};
