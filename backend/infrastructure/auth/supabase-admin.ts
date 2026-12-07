import "server-only";
import { createClient } from "@supabase/supabase-js";
import { InfrastructureError } from "@/shared/errors";
/** Administrative credentials never cross the server boundary. */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_"))
    throw new InfrastructureError(
      "Falta configurar la clave privada de Supabase en el servidor.",
    );
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(12000) }),
    },
  });
}
