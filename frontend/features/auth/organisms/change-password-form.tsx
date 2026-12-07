"use client";
import { useState } from "react";
import { Button } from "@/frontend/components/atoms/button";
import { passwordApi } from "../services/password-api";
export function ChangePasswordForm({
  token,
  onChanged,
}: {
  token: string;
  onChanged: () => Promise<void>;
}) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className="panel settings-card mt">
      <div>
        <h2>Cambiar mi contraseña</h2>
        <p>
          Confirma tu contraseña actual. Después del cambio vuelve a iniciar
          sesión.
        </p>
      </div>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          try {
            await passwordApi.change(token, {
              current_password: current,
              password,
              confirm_password: confirmation,
            });
            setCurrent("");
            setPassword("");
            setConfirmation("");
            await onChanged();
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
        <div className="form-grid">
          <label>
            Contraseña actual
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
          </label>
          <label>
            Nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label>
            Repetir nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              maxLength={128}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? "Actualizando…" : "Cambiar contraseña"}
        </Button>
      </form>
    </section>
  );
}
