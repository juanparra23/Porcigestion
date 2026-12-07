import { z } from "zod";
export const commerceSchemas = {
  contact: z.object({
    name: z.string().trim().min(1).max(200),
    kind: z.enum(["Cliente", "Proveedor"]),
    document: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(200).optional(),
    ),
    phone: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(200).optional(),
    ),
  }),
  purchase: z.object({
    date: z.iso.date(),
    invoice: z.string().trim().min(1).max(200),
    contact_id: z.uuid(),
    paid: z.coerce.number().min(0).max(1000000000).multipleOf(0.01),
    due_date: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
    lines: z
      .array(
        z.object({
          product_id: z.uuid(),
          quantity: z.coerce.number().positive().max(1000000).multipleOf(0.001),
          unit_cost: z.coerce
            .number()
            .positive()
            .max(100000000)
            .multipleOf(0.01),
        }),
      )
      .min(1)
      .max(50),
  }),
  sale: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    quantity: z.coerce.number().int().min(1).max(1000000000),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    unit_price: z.coerce.number().min(0.01).max(1000000000).multipleOf(0.01),
    contact_id: z.uuid(),
    destination: z.string().trim().min(1).max(200),
    paid: z.coerce.number().min(0).max(1000000000).multipleOf(0.01),
    due_date: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.iso.date().optional(),
    ),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type CommerceInputs = {
  [K in keyof typeof commerceSchemas]: z.output<(typeof commerceSchemas)[K]>;
};
