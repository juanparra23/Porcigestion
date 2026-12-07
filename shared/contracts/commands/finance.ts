import { z } from "zod";
export const financeSchemas = {
  expense: z.object({
    date: z.iso.date(),
    lot_id: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.uuid().optional(),
    ),
    category: z.enum([
      "Mano de obra",
      "Alojamiento",
      "Transporte",
      "Servicios",
      "Lechones",
      "Otros",
    ]),
    amount: z.coerce.number().min(0.01).max(1000000000).multipleOf(0.01),
    paid: z.coerce.number().min(0).max(1000000000).multipleOf(0.01),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  payment: z.object({
    ledger_id: z.uuid(),
    amount: z.coerce.number().min(0.01).max(1000000000).multipleOf(0.01),
    date: z.iso.date(),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type FinanceInputs = {
  [K in keyof typeof financeSchemas]: z.output<(typeof financeSchemas)[K]>;
};
