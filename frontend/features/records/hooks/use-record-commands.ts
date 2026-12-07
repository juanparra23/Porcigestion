"use client";
import { useRef, type RefObject } from "react";
import { authService } from "@/frontend/features/auth/services/auth-service";
import { farmApi } from "@/frontend/features/workspace/services/workspace-api";
import { ApiError } from "@/frontend/services/http-client";
export type RequestKey = { id: string; signature: string };
type Dependencies = {
  token: string | null;
  loaded: boolean;
  hasFarm: boolean;
  canRecord: (type: string) => boolean;
  identity: RefObject<string | null>;
  writeKey: RefObject<RequestKey | null>;
  load: (token: string) => Promise<boolean>;
  endSession: (message?: string) => void;
  setToast: (message: string) => void;
};
export function useRecordCommands({
  token,
  loaded,
  hasFarm,
  canRecord,
  identity,
  writeKey: writeKeyRef,
  load,
  endSession,
  setToast,
}: Dependencies) {
  const writing = useRef(false);
  async function save(type: string, payload: Record<string, unknown>) {
    if (!token || !loaded)
      throw new Error("Inicia sesión y carga tu granja antes de guardar.");
    if (type === "create_farm" || !hasFarm || !canRecord(type))
      throw new Error("Tu rol no tiene permiso para esta operación.");
    if (writing.current)
      throw new Error("Ya hay un registro en proceso de guardado.");
    const userId = identity.current;
    const signature = JSON.stringify({ type, payload });
    if (writeKeyRef.current?.signature !== signature)
      writeKeyRef.current = { id: crypto.randomUUID(), signature };
    const requestId = writeKeyRef.current.id;
    writing.current = true;
    try {
      const result = await authService.getSession();
      if (result.error) throw result.error;
      const session = result.data.session;
      if (
        !session ||
        session.user.id !== userId ||
        identity.current !== userId
      ) {
        endSession("Tu sesión cambió. Inicia sesión nuevamente.");
        throw new Error("La sesión ya no permite guardar este registro.");
      }
      await farmApi.sendCommand(session.access_token, {
        type,
        payload,
        requestId,
      });
      writeKeyRef.current = null;
      if (identity.current !== userId) return;
      const refreshed = await load(session.access_token);
      if (identity.current === userId)
        setToast(
          refreshed
            ? "Registro guardado en la granja."
            : "Registro guardado. No se pudo actualizar la vista; reintenta la carga.",
        );
    } catch (e) {
      if (e instanceof ApiError && e.status === 401)
        endSession("Tu sesión expiró. Inicia sesión nuevamente.");
      throw e;
    } finally {
      writing.current = false;
    }
  }
  async function complete(id: string) {
    try {
      await save("complete_task", { id });
    } catch (e) {
      setToast(e instanceof Error ? e.message : "No se pudo completar.");
    }
  }

  return { save, complete };
}
