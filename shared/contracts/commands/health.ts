import { z } from "zod";
export const healthSchemas = {
  treatment: z.object({
    date: z.iso.date(),
    lot_id: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.uuid().optional(),
    ),
    animal_id: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.uuid().optional(),
    ),
    product_id: z.uuid(),
    quantity: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    dose: z.string().trim().min(1).max(200),
    responsible: z.string().trim().min(1).max(200),
    next_date: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type HealthInputs = {
  [K in keyof typeof healthSchemas]: z.output<(typeof healthSchemas)[K]>;
};
