"use client";
import { useRef, useState, type FormEvent } from "react";
import { Plus, LoaderCircle } from "lucide-react";
import { Button } from "@/frontend/components/atoms/button";
import type { CreatePlatformFarm } from "@/shared/contracts/platform";

export function CreateFarmForm({
  busy,
  onCreate,
  accountId = "",
}: {
  busy: boolean;
  onCreate: (
    requestId: string,
    payload: CreatePlatformFarm,
  ) => Promise<unknown>;
  accountId?: string;
}) {
  const [error, setError] = useState("");
  const request = useRef<{ id: string; signature: string } | null>(null);
  const pending = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload: CreatePlatformFarm = {
      name: String(values.get("name") || "").trim(),
      gestation_days: Number(values.get("gestation_days")),
      owner_name: String(values.get("owner_name") || "").trim(),
      owner_email: String(values.get("owner_email") || "")
        .trim()
        .toLowerCase(),
      password: String(values.get("password") || ""),
    };
    if (payload.password !== values.get("confirm_password")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    // Keep only a request ID and noncredential fields across reloads; never persist passwords.
    const { password: credential, ...details } = payload;
    if (!credential) return;
    const signature = JSON.stringify(details);
    const storageKey = `porcigestion:platform-request:${accountId}`;
    if (!request.current) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        if (saved?.signature === signature && typeof saved.id === "string")
          request.current = saved;
      } catch {
        /* Storage may be unavailable; in-memory retries still work. */
      }
    }
    if (request.current?.signature !== signature)
      request.current = { id: crypto.randomUUID(), signature };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(request.current));
    } catch {
      /* Optional retry journal. */
    }
    pending.current = true;
    setError("");
    try {
      await onCreate(request.current.id, payload);
      request.current = null;
      form.reset();
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        /* Optional retry journal. */
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No fue posible crear la granja.",
      );
    } finally {
      pending.current = false;
    }
  }
  return (
    <section
      className="panel platform-create"
      aria-labelledby="create-farm-title"
    >
      <header className="panel-heading">
        <div>
          <h2 id="create-farm-title">Crear granja y cuenta del dueño</h2>
          <p>
            La nueva granja empezará vacía. Su dueño podrá crear al
            administrador y a sus trabajadores.
          </p>
        </div>
      </header>
      <form onSubmit={submit} autoComplete="off">
        <fieldset disabled={busy}>
          <legend>Datos de la granja</legend>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="platform-farm-name">Nombre de la granja</label>
              <input
                id="platform-farm-name"
                name="name"
                required
                minLength={2}
                maxLength={120}
              />
            </div>
            <div className="form-field">
              <label htmlFor="platform-gestation">
                Proyección de gestación (días)
              </label>
              <input
                id="platform-gestation"
                name="gestation_days"
                type="number"
                required
                min={100}
                max={130}
                step={1}
                defaultValue={114}
              />
            </div>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Cuenta del dueño</legend>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="platform-owner-name">Nombre del dueño</label>
              <input
                id="platform-owner-name"
                name="owner_name"
                required
                minLength={2}
                maxLength={200}
                autoComplete="off"
              />
            </div>
            <div className="form-field">
              <label htmlFor="platform-owner-email">Correo del dueño</label>
              <input
                id="platform-owner-email"
                name="owner_email"
                type="email"
                required
                maxLength={200}
                autoComplete="off"
              />
              <small>
                Usa un correo que todavía no tenga una cuenta en PorciGestión.
              </small>
            </div>
            <div className="form-field">
              <label htmlFor="platform-owner-password">
                Contraseña inicial
              </label>
              <input
                id="platform-owner-password"
                name="password"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
              />
              <small>
                Mínimo 10 caracteres. Entrégala al dueño por un medio privado.
              </small>
            </div>
            <div className="form-field">
              <label htmlFor="platform-confirm-password">
                Repetir contraseña
              </label>
              <input
                id="platform-confirm-password"
                name="confirm_password"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
              />
            </div>
          </div>
        </fieldset>
        <p>
          El dueño ingresará directamente con correo y contraseña, sin confirmar
          un correo. Tendrá acceso únicamente a su granja.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error} Si hubo un fallo de conexión, reintenta con los mismos datos
            y la misma contraseña.
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={18} />
          ) : (
            <Plus size={18} />
          )}
          {busy ? "Creando granja…" : "Crear granja y dueño"}
        </Button>
      </form>
    </section>
  );
}
