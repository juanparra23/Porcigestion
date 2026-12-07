"use client";
import { useState } from "react";
import type { PlatformFarm } from "@/shared/contracts/platform";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/frontend/components/molecules/dialog";
import { Button } from "@/frontend/components/atoms/button";
export function OwnerPasswordDialog({
  farm,
  close,
  save,
}: {
  farm: PlatformFarm;
  close: () => void;
  save: (
    farmId: string,
    input: { requestId: string; password: string; confirm_password: string },
  ) => Promise<void>;
}) {
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent>
        <DialogTitle>Recuperar acceso del dueño</DialogTitle>
        <DialogDescription>
          {farm.name} · {farm.owner_email}. No se enviarán correos.
        </DialogDescription>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (password !== confirmation) {
              setError("Las contraseñas deben coincidir.");
              return;
            }
            setBusy(true);
            setError("");
            try {
              await save(farm.id, {
                requestId,
                password,
                confirm_password: confirmation,
              });
              setPassword("");
              setConfirmation("");
              close();
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "No se pudo cambiar la contraseña.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Nueva contraseña
            <input
              type="password"
              required
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setRequestId(crypto.randomUUID());
              }}
            />
          </label>
          <label>
            Repetir contraseña
            <input
              type="password"
              required
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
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
            <Button type="submit" disabled={busy}>
              Restablecer contraseña
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
