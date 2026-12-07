import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { AccountCredentials } from "../credentials";
import { supabaseAdmin } from "@/backend/infrastructure/auth/supabase-admin";
import {
  AuthenticationError,
  BusinessRuleError,
  InfrastructureError,
} from "@/shared/errors";
export const credentials: AccountCredentials = {
  async verify(email, password) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key)
      throw new InfrastructureError("La autenticación no está configurada.");
    const result = await createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(12000) }),
      },
    }).auth.signInWithPassword({ email, password });
    if (result.error || !result.data.user)
      throw new AuthenticationError("La contraseña actual no es correcta.");
  },
  async change(userId, password) {
    const admin = supabaseAdmin();
    const result = await admin.auth.admin.updateUserById(userId, { password });
    if (result.error?.code === "weak_password")
      throw new BusinessRuleError(
        "La contraseña no cumple la política de seguridad.",
      );
    if (result.error || !result.data.user)
      throw new InfrastructureError(
        "No se pudo cambiar la contraseña. Reintenta.",
      );
  },
};
