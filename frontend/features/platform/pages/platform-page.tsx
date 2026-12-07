"use client";
import Link from "next/link";
import { useState } from "react";
import type { PlatformFarm } from "@/shared/contracts/platform";
import { OwnerPasswordDialog } from "../organisms/owner-password-dialog";
import { ArrowLeft, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/frontend/components/atoms/button";
import { AuthForm } from "@/frontend/features/auth/organisms/auth-form";
import { usePlatformController } from "../hooks/use-platform-controller";
import { CreateFarmForm } from "../organisms/create-farm-form";
import { FarmsList } from "../organisms/farms-list";
import "../platform.css";

export function PlatformPage() {
  const state = usePlatformController();
  const [recover, setRecover] = useState<PlatformFarm | null>(null);
  return (
    <main className="platform-shell">
      {recover && state.access === "workspace" && (
        <OwnerPasswordDialog
          farm={recover}
          close={() => setRecover(null)}
          save={state.resetOwnerPassword}
        />
      )}
      <header className="platform-header">
        <Link href="/" className="platform-brand">
          <ShieldCheck size={26} />
          <span>
            PorciGestión<small>Administración de la plataforma</small>
          </span>
        </Link>
        <div className="platform-header-actions">
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft size={16} /> Ir a mi granja
            </Link>
          </Button>
          {state.email && (
            <Button
              variant="ghost"
              disabled={state.creating}
              onClick={state.logout}
            >
              <LogOut size={16} /> Cerrar sesión
            </Button>
          )}
        </div>
      </header>
      {state.access === "signin" || state.access === "configuration" ? (
        <section className="panel auth-dialog platform-access">
          {state.error && (
            <p role="alert" className="form-error">
              {state.error}
            </p>
          )}
          {state.access === "configuration" ? (
            <>
              <h1>Configura el acceso a PorciGestión</h1>
              <p>Falta conectar la autenticación del servidor.</p>
            </>
          ) : (
            <AuthForm
              title="Administrar PorciGestión"
              description="Ingresa con tu cuenta de administrador de la plataforma."
              submitLabel="Ingresar al panel general"
              footer="Este acceso se habilita únicamente desde la configuración privada del servidor."
            />
          )}
        </section>
      ) : state.access === "loading" ? (
        <section className="panel platform-access" role="status">
          <h1>Verificando tu acceso…</h1>
          <p>Comprobando la cuenta administradora de PorciGestión.</p>
        </section>
      ) : state.access === "forbidden" ? (
        <section className="panel platform-access">
          <h1>Acceso restringido</h1>
          <p role="alert">{state.error}</p>
          <p>
            Los dueños, administradores y trabajadores gestionan su propia
            granja desde el inicio.
          </p>
          <Button asChild>
            <Link href="/">Volver a mi granja</Link>
          </Button>
        </section>
      ) : (
        <>
          <div className="platform-intro">
            <div>
              <span className="eyebrow">ADMINISTRACIÓN GENERAL</span>
              <h1>Una nueva granja, su propio espacio.</h1>
              <p>
                Crea la granja y entrega al dueño sus credenciales para empezar
                a trabajar.
              </p>
              <small>Tu cuenta: {state.email}</small>
            </div>
            <Button
              variant="outline"
              disabled={state.refreshing || state.creating}
              onClick={state.refresh}
            >
              <RefreshCw size={16} /> Actualizar granjas
            </Button>
          </div>
          {state.message && (
            <div className="platform-success" role="status">
              {state.message}
            </div>
          )}
          {state.error && (
            <p role="alert" className="form-error">
              {state.error}
            </p>
          )}
          {state.access === "workspace" && (
            <div className="platform-grid">
              <CreateFarmForm
                key={state.accountId}
                accountId={state.accountId}
                busy={state.creating}
                onCreate={state.createFarm}
              />
              <FarmsList farms={state.farms} onReset={setRecover} />
            </div>
          )}
        </>
      )}
    </main>
  );
}
