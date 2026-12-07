import { z } from "zod";
export const inventorySchemas = {
  product: z.object({
    name: z.string().trim().min(1).max(200),
    category: z.enum([
      "Concentrado",
      "Medicamento",
      "Vacuna",
      "Insumo",
      "Herramienta",
    ]),
    unit: z.enum(["kg", "ml", "dosis", "unidad"]),
    minimum: z.coerce.number().min(0).max(1000000000).multipleOf(0.001),
    expires_on: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
  }),
};
export type InventoryInputs = {
  [K in keyof typeof inventorySchemas]: z.output<(typeof inventorySchemas)[K]>;
};
