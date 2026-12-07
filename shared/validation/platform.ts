import { z } from "zod";

// Separate from commands and roles inside a farm: this is a platform operation.
export const platformFarmSchema = z.object({
  name: z.string().trim().min(2).max(120),
  gestation_days: z.number().int().min(100).max(130),
  owner_name: z.string().trim().min(2).max(200),
  owner_email: z
    .email()
    .max(200)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(10).max(128),
});

export const platformCommandSchema = z.object({
  requestId: z.uuid(),
  payload: platformFarmSchema,
});
