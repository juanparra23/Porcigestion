import {
  changePasswordSchema,
  type ChangePassword,
} from "@/shared/contracts/auth";
import { createApiTransport } from "@/frontend/services/http-client";
const request = createApiTransport("/api/auth/password");
export const passwordApi = {
  async change(token: string, input: ChangePassword) {
    const parsed = changePasswordSchema.safeParse(input);
    if (!parsed.success)
      throw new Error(
        input.password !== input.confirm_password
          ? "Las contraseñas deben coincidir."
          : "Verifica la contraseña actual y una nueva de al menos 10 caracteres.",
      );
    const result = await request<{ success?: boolean }>(token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    if (result?.success !== true)
      throw new Error("El servidor no confirmó el cambio de contraseña.");
  },
};
