import { z } from "zod";
export const reproductionSchemas = {
  heat: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    heat_number: z.coerce.number().int().min(1).max(1000000000),
    next_date: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  service: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    male: z.string().trim().min(1).max(200),
    method: z.enum(["Inseminación", "Monta natural"]),
    check_date: z.iso.date(),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  diagnosis: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    result: z.enum(["Positivo", "Negativo"]),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  failure: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    cause: z.enum([
      "Repetición de celo",
      "Aborto",
      "Vacía",
      "Descarte",
      "Muerte",
    ]),
    destination: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(200).optional(),
    ),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type ReproductionInputs = {
  [K in keyof typeof reproductionSchemas]: z.output<
    (typeof reproductionSchemas)[K]
  >;
};
