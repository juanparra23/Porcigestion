"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { authService } from "@/frontend/features/auth/services/auth-service";
import { platformApi } from "@/frontend/features/platform/services/platform-api";
import { ApiError } from "@/frontend/services/http-client";
import type {
  CreatePlatformFarm,
  PlatformFarm,
} from "@/shared/contracts/platform";

type Access =
  "loading" | "configuration" | "signin" | "forbidden" | "error" | "workspace";

export function usePlatformController() {
  const [access, setAccess] = useState<Access>(
    authService.configured ? "loading" : "configuration",
  );
  const [session, setSession] = useState<Session | null>(null);
  const [farms, setFarms] = useState<PlatformFarm[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const currentUser = useRef<string | null>(null);
  const currentToken = useRef<string | null>(null);
  const sequence = useRef(0);
  const writing = useRef(false);
  const invalidateRequests = useCallback(() => {
    sequence.current++;
  }, []);

  const refresh = useCallback(async (token: string) => {
    const seq = ++sequence.current;
    setRefreshing(true);
    setError("");
    try {
      const result = await platformApi.getSnapshot(token);
      if (seq !== sequence.current) return;
      setFarms(result.farms);
      setAccess("workspace");
    } catch (error) {
      if (seq !== sequence.current) return;
      setFarms([]);
      setError(
        error instanceof Error ? error.message : "No se pudo cargar el panel.",
      );
      setAccess(
        error instanceof ApiError && error.status === 403
          ? "forbidden"
          : error instanceof ApiError && error.status === 401
            ? "signin"
            : "error",
      );
    } finally {
      if (seq === sequence.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authService.configured) return;
    let active = true;
    let events = 0;
    function apply(session: Session | null) {
      if (!active) return;
      const id = session?.user.id || null;
      if (id !== currentUser.current) {
        sequence.current++;
        setFarms([]);
        setError("");
        setMessage("");
        setAccess(session ? "loading" : "signin");
      }
      currentUser.current = id;
      currentToken.current = session?.access_token || null;
      setSession(session);
      if (!session) {
        sequence.current++;
        setAccess("signin");
      } else void refresh(session.access_token);
    }
    const {
      data: { subscription },
    } = authService.onAuthStateChange((_event, session) => {
      events++;
      apply(session);
    });
    const initialEvents = events;
    void authService
      .getSession()
      .then((result) => {
        if (result.error) throw result.error;
        if (events === initialEvents) apply(result.data.session);
      })
      .catch(() => {
        if (active && events === initialEvents) {
          apply(null);
          setError("No se pudo recuperar la sesión. Inicia sesión nuevamente.");
        }
      });
    return () => {
      active = false;
      invalidateRequests();
      subscription.unsubscribe();
    };
  }, [invalidateRequests, refresh]);

  async function createFarm(requestId: string, payload: CreatePlatformFarm) {
    if (writing.current) throw new Error("Hay una creación en curso.");
    if (!session || access !== "workspace")
      throw new Error(
        "Inicia sesión con la cuenta administradora de PorciGestión.",
      );
    const actor = session.user.id;
    writing.current = true;
    setCreating(true);
    setMessage("");
    try {
      const result = await platformApi.createFarm(
        currentToken.current || session.access_token,
        requestId,
        payload,
      );
      if (currentUser.current !== actor)
        throw new Error(
          "La sesión cambió. Consulta la lista con la cuenta que inició la solicitud.",
        );
      setMessage(
        `Granja ${payload.name} creada. El dueño puede ingresar con ${payload.owner_email} y la contraseña que le asignaste. Entrega las credenciales por un medio privado.`,
      );
      // A list refresh failure must not turn a confirmed creation into an apparent failure.
      void refresh(currentToken.current || session.access_token);
      return result;
    } catch (error) {
      if (
        currentUser.current === actor &&
        error instanceof ApiError &&
        [401, 403].includes(error.status)
      ) {
        sequence.current++;
        setFarms([]);
        setAccess(error.status === 403 ? "forbidden" : "signin");
        setError(error.message);
      }
      throw error;
    } finally {
      writing.current = false;
      setCreating(false);
    }
  }

  async function logout() {
    const result = await authService.signOut();
    if (result.error) setError("No se pudo cerrar la sesión. Reintenta.");
  }
  async function resetOwnerPassword(
    farmId: string,
    input: { requestId: string; password: string; confirm_password: string },
  ) {
    if (!session || access !== "workspace")
      throw new Error(
        "Inicia sesión con la cuenta administradora de PorciGestión.",
      );
    const actor = session.user.id;
    await platformApi.resetOwnerPassword(
      currentToken.current || session.access_token,
      farmId,
      input,
    );
    if (currentUser.current !== actor)
      throw new Error(
        "La sesión cambió. Revisa el acceso con la cuenta administradora.",
      );
    setMessage(
      "Contraseña del dueño restablecida. Entrega la nueva credencial por un medio privado.",
    );
  }

  return {
    access,
    farms,
    error,
    message,
    refreshing,
    creating,
    email: session?.user.email || "",
    accountId: session?.user.id || "",
    createFarm,
    logout,
    resetOwnerPassword,
    refresh: () => session && refresh(session.access_token),
  };
}
