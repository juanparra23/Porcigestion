import { z } from "zod";
import { areaStages } from "@/shared/contracts/farm";
export const lotsSchemas = {
  area: z.object({
    code: z.string().trim().min(1).max(100),
    name: z.string().trim().min(2).max(200),
    stage: z.enum(areaStages),
  }),
  corral: z.object({
    area_id: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.uuid().optional(),
    ),
    code: z.string().trim().min(1).max(200),
    stage: z.enum(areaStages),
    capacity: z.coerce.number().int().min(1).max(1000000000),
  }),
  lot: z.object({
    code: z.string().trim().min(1).max(200),
    stage: z.enum(["Lactancia", "Precebo", "Levante", "Ceba"] as [
      string,
      ...string[],
    ]),
    corral_id: z.uuid(),
    date: z.iso.date(),
    quantity: z.coerce.number().int().min(1).max(1000000000),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    age_days: z.coerce.number().int().min(0).max(1000000000),
    amount: z.coerce.number().min(0).max(1000000000).multipleOf(0.01),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  mortality: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    quantity: z.coerce.number().int().min(1).max(1000000000),
    sex: z.enum(["Hembra", "Macho", "Sin determinar"]),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    cause: z.string().trim().min(1).max(200),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  weight: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    weight: z.coerce.number().min(0.001).max(1000000000).multipleOf(0.001),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
  transfer: z.object({
    date: z.iso.date(),
    lot_id: z.uuid(),
    corral_id: z.uuid(),
    stage: z.enum(["Lactancia", "Precebo", "Levante", "Ceba"] as [
      string,
      ...string[],
    ]),
    notes: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.string().trim().min(1).max(3000).optional(),
    ),
  }),
};
export type LotsInputs = {
  [K in keyof typeof lotsSchemas]: z.output<(typeof lotsSchemas)[K]>;
};
