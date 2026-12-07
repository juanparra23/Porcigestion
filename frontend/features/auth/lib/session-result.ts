import type { Session } from "@supabase/supabase-js";

export function requireSignedInSession(result: {
  data: { session: Session | null };
  error: { message: string } | null;
}): Session {
  if (result.error) throw new Error(result.error.message);
  if (!result.data.session)
    throw new Error(
      "No se pudo abrir tu sesión. Contacta al administrador para revisar la configuración de acceso directo.",
    );
  return result.data.session;
}
