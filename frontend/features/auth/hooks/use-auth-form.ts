"use client";
import { useState, type FormEvent } from "react";
import { authService } from "@/frontend/features/auth/services/auth-service";
import { requireSignedInSession } from "../lib/session-result";

export function useAuthForm() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authService.signIn(email, password);
      requireSignedInSession(result);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "No fue posible ingresar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    busy,
    submit,
    configured: authService.configured,
  };
}
