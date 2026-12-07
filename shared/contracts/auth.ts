import { z } from "zod";
export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1).max(128),
    password: z.string().min(10).max(128),
    confirm_password: z.string().min(10).max(128),
  })
  .strict()
  .refine((value) => value.password === value.confirm_password, {
    message: "Las contraseñas deben coincidir.",
    path: ["confirm_password"],
  });
export type ChangePassword = z.output<typeof changePasswordSchema>;
