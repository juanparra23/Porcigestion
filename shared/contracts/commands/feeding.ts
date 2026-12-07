import { z } from "zod";
export const feedingSchemas = {
  feed: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    product_id: z.uuid(),
    quantity: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type FeedingInputs = {
  [K in keyof typeof feedingSchemas]: z.output<(typeof feedingSchemas)[K]>;
};
