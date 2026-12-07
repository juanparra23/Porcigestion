import {
  InfrastructureError,
  ConflictError,
  BusinessRuleError,
} from "@/shared/errors";
import "server-only";
import { createClient } from "@supabase/supabase-js";

import type { AccountCreator } from "@/backend/shared/application/accounts";

export const createConfirmedAccount: AccountCreator = async (account) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_"))
    throw new InfrastructureError(
      "La creación de cuentas está pendiente de configuración del servidor. Falta la clave privada de Supabase para administrar usuarios.",
    );
  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(12000) }),
    },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email: account.email,
    password: account.password,
    email_confirm: true,
    user_metadata: { name: account.name },
    app_metadata: {
      porcigestion_provision: {
        farm_id: account.farmId,
        owner_id: account.ownerId,
        request_id: account.requestId,
        purpose: account.purpose,
        fingerprint: account.fingerprint,
      },
    },
  });
  if (error) {
    if (["email_exists", "user_already_exists"].includes(error.code || ""))
      throw new ConflictError(
        "Este correo ya tiene una cuenta. Usa Agregar usuario existente.",
      );
    if (error.code === "weak_password")
      throw new BusinessRuleError(
        "La contraseña no cumple la política de seguridad de Supabase.",
      );
    throw new InfrastructureError(
      "Supabase no pudo crear la cuenta. Revisa la configuración administrativa y reintenta.",
    );
  }
  if (!data.user)
    throw new InfrastructureError(
      "Supabase no confirmó la creación de la cuenta.",
    );
  return data.user.id;
};
