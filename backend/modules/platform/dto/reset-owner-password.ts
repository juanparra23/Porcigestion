import { z } from "zod";
export const resetOwnerPasswordDto = z
  .object({
    requestId: z.uuid(),
    password: z.string().min(10).max(128),
    confirm_password: z.string().min(10).max(128),
  })
  .strict()
  .refine((value) => value.password === value.confirm_password, {
    message: "Las contraseñas deben coincidir.",
    path: ["confirm_password"],
  });
export type ResetOwnerPasswordDto = z.output<typeof resetOwnerPasswordDto>;
