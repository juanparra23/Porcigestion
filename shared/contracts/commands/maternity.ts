import { z } from "zod";
export const maternitySchemas = {
  farrowing: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    corral_id: z.uuid(),
    code: z.string().trim().min(1).max(200),
    alive: z.coerce.number().int().min(1).max(1000000000),
    dead: z.coerce.number().int().min(0).max(1000000000),
    mummies: z.coerce.number().int().min(0).max(1000000000),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    duration: z.coerce.number().min(0).max(1000000000).multipleOf(0.001),
    wean_date: z.iso.date(),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  birth: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    piglet: z.coerce.number().int().min(1).max(1000000000),
    time: z.string().trim().min(1).max(200),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  temperature: z.object({
    date: z.iso.date(),
    animal_id: z.uuid(),
    shift: z.enum(["a.m.", "p.m."]),
    temperature: z.coerce.number().min(25).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  adoption: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    target_id: z.uuid(),
    quantity: z.coerce.number().int().min(1).max(1000000000),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  weaning: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    corral_id: z.uuid(),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type MaternityInputs = {
  [K in keyof typeof maternitySchemas]: z.output<(typeof maternitySchemas)[K]>;
};
