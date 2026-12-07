import { z } from "zod";
export const animalsSchemas = {
  animal: z.object({
    tag: z.string().trim().min(1).max(200),
    sex: z.enum(["Hembra", "Macho"]),
    breed: z.string().trim().min(1).max(200),
    category: z.enum([
      "Hembra de reemplazo",
      "Hembra reproductora",
      "Macho reproductor",
    ]),
    corral_id: z.uuid(),
    born_on: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
    parity: z.coerce.number().int().min(0).max(1000000000),
  }),
};
export type AnimalsInputs = {
  [K in keyof typeof animalsSchemas]: z.output<(typeof animalsSchemas)[K]>;
};
