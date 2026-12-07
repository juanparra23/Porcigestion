"use client";

import { ShieldCheck, LoaderCircle } from "lucide-react";
import { useAuthForm } from "../hooks/use-auth-form";
import { Button } from "@/frontend/components/atoms/button";
export function AuthForm({
  title = "Bienvenido a tu granja",
  description = "Ingresa con la cuenta que te entregó el administrador de tu granja.",
  submitLabel = "Ingresar a mi granja",
  footer = "Si aún no tienes acceso, pide al administrador que cree tu cuenta.",
}: {
  title?: string;
  description?: string;
  submitLabel?: string;
  footer?: string;
}) {
  const { email, setEmail, password, setPassword, error, busy, submit } =
    useAuthForm();
  return (
    <>
      <h1>{title}</h1>
      <p>{description}</p>
      <form onSubmit={submit}>
        <label>
          Correo electrónico
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Contraseña
          <input
            required
            minLength={8}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? (
            <LoaderCircle className="spin" size={18} />
          ) : (
            <ShieldCheck size={18} />
          )}{" "}
          {submitLabel}
        </Button>
        <p className="auth-switch">{footer}</p>
      </form>
    </>
  );
}
