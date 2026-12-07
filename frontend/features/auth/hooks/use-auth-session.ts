"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { authService } from "@/frontend/features/auth/services/auth-service";

/** Owns account identity; workspace data is cleared whenever the account changes. */
export function useAuthSession(
  clearWorkspace: () => void,
  setError: (message: string) => void,
) {
  const [ready, setReady] = useState(!authService.configured);
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const identity = useRef<string | null>(null);
  const endSession = useCallback(
    (message = "") => {
      identity.current = null;
      setToken(null);
      setEmail("");
      clearWorkspace();
      setError(message);
    },
    [clearWorkspace, setError],
  );
  useEffect(() => {
    if (!authService.configured) return;
    let active = true,
      events = 0;
    function applySession(session: Session | null) {
      if (!active) return;
      const id = session?.user.id || null;
      if (identity.current !== id) {
        clearWorkspace();
        setError("");
      }
      identity.current = id;
      setToken(session?.access_token || null);
      setEmail(session?.user.email || "");
      setReady(true);
    }
    const {
      data: { subscription },
    } = authService.onAuthStateChange((_event, session) => {
      events++;
      applySession(session);
    });
    const initialEvents = events;
    void authService
      .getSession()
      .then((result) => {
        if (result.error) throw result.error;
        if (events === initialEvents) applySession(result.data.session);
      })
      .catch(() => {
        if (active && events === initialEvents) {
          endSession(
            "No fue posible recuperar la sesión. Inicia sesión nuevamente.",
          );
          setReady(true);
        }
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [clearWorkspace, endSession, setError]);
  async function logout() {
    endSession();
    try {
      const result = await authService.signOut();
      if (result.error) throw result.error;
    } catch {
      setError(
        "No fue posible cerrar la sesión en el servidor. Reintenta el cierre.",
      );
    }
  }
  return { ready, token, email, identity, endSession, logout };
}
