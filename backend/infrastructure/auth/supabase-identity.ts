import { InfrastructureError, AuthenticationError } from "@/shared/errors";
import "server-only";
import { createClient } from "@supabase/supabase-js";
export async function identity(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new InfrastructureError(
      "Configura la URL y la clave pública de Supabase para activar el acceso real.",
    );
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token)
    throw new AuthenticationError("Inicia sesión para acceder a tu granja.");
  const { data, error } = await createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.getUser(token);
  if (error || !data.user)
    throw new AuthenticationError(
      "Tu sesión expiró. Inicia sesión nuevamente.",
    );
  return { id: data.user.id, email: data.user.email || "" };
}
