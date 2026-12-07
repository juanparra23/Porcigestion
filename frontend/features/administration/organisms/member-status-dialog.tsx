"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/frontend/components/molecules/dialog";
import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
import type { Row } from "@/shared/contracts/farm";
export function MemberStatusDialog({
  member,
  close,
}: {
  member: Row;
  close: () => void;
}) {
  const { save } = useFarm();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = member.active === false;
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent>
        <DialogTitle>
          {active ? "Reactivar acceso" : "Desactivar acceso"}
        </DialogTitle>
        <DialogDescription>
          {String(member.email)}. Se conservará su historial de registros.
        </DialogDescription>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await save("member_status", {
                user_id: member.user_id,
                active,
                reason,
              });
              close();
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "No se pudo actualizar el acceso.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Motivo
            <textarea
              required
              minLength={10}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="modal-footer">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={close}
            >
              Cancelar
            </Button>
            <Button disabled={busy} type="submit">
              Confirmar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
