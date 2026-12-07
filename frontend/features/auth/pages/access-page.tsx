import { PiggyBank } from "lucide-react";
import { AuthForm } from "../organisms/auth-form";
import { useFarm } from "@/frontend/context/farm-context";
import { ConnectionError } from "@/frontend/components/molecules/connection-error";
import { Button } from "@/frontend/components/atoms/button";

export function AccessPage() {
  const { access, error, logout } = useFarm();
  return (
    <main className="access-page">
      <section
        className="access-card auth-dialog"
        aria-label="Acceso a PorciGestión"
      >
        <span className="auth-logo">
          <PiggyBank size={36} />
        </span>
        <span className="eyebrow">PORCIGESTIÓN · TU GRANJA, BAJO CONTROL</span>
        {access === "configuration" ? (
          <>
            <h1>El acceso está pendiente de configuración</h1>
            <p>
              Hace falta conectar el servicio de autenticación para ingresar a
              la granja. Comunícate con quien administra la aplicación para
              habilitarlo.
            </p>
          </>
        ) : access === "error" ? (
          <>
            <h1>Necesitamos recuperar la conexión</h1>
            <ConnectionError />
            <Button variant="ghost" onClick={logout}>
              Cerrar sesión
            </Button>
          </>
        ) : (
          <>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <AuthForm />
          </>
        )}
      </section>
    </main>
  );
}
