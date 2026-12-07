import { z } from "zod";
import {
  permissionKeys,
  workerPermissions,
} from "@/shared/security/permissions";
export const teamSchemas = {
  member_status: z.object({
    user_id: z.uuid(),
    active: z.boolean(),
    reason: z.string().trim().min(10).max(1000),
  }),
  reset_member_password: z
    .object({
      user_id: z.uuid(),
      password: z.string().min(10).max(128),
      confirm_password: z.string().min(10).max(128),
    })
    .refine((value) => value.password === value.confirm_password, {
      message: "Las contraseñas deben coincidir",
      path: ["confirm_password"],
    }),
  member: z.object({
    email: z.email().max(200),
    role: z.enum(["Operario", "Administrador de granja"] as [
      string,
      ...string[],
    ]),
    permissions: z
      .array(z.enum(permissionKeys as [string, ...string[]]))
      .max(permissionKeys.length)
      .default(workerPermissions),
  }),
  create_worker: z.object({
    name: z.string().trim().min(1).max(200),
    email: z.email().max(200),
    password: z.string().min(10).max(128),
    role: z.enum(["Operario", "Administrador de granja"]).default("Operario"),
    permissions: z
      .array(z.enum(permissionKeys as [string, ...string[]]))
      .max(permissionKeys.length)
      .default(workerPermissions),
  }),
};
export type TeamInputs = {
  [K in keyof typeof teamSchemas]: z.output<(typeof teamSchemas)[K]>;
};
