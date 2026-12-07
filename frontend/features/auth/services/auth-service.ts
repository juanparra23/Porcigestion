import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { supabase } from "./supabase-client";

function client() {
  if (!supabase)
    throw new Error("El acceso a la granja todavía no está configurado.");
  return supabase;
}

export const authService = {
  configured: !!supabase,
  getSession: () => client().auth.getSession(),
  signIn: (email: string, password: string) =>
    client().auth.signInWithPassword({ email, password }),
  signOut: () => client().auth.signOut(),
  onAuthStateChange: (
    callback: (
      event: AuthChangeEvent,
      session: Session | null,
    ) => void | Promise<void>,
  ) => client().auth.onAuthStateChange(callback),
};
