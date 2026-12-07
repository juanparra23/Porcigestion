"use client";
import { LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/frontend/components/atoms/button";
import { Badge } from "@/frontend/components/atoms/badge";
import { useFarm } from "@/frontend/context/farm-context";
import { roleLabel } from "@/shared/contracts/farm";
import { ChangePasswordForm } from "@/frontend/features/auth/organisms/change-password-form";

export function SettingsPage() {
  const { data, email, role, isOwner, isAdmin, go, logout, token } = useFarm();
  return (
    <>
      <section className="panel settings-card">
        <div>
          <span className="eyebrow">ESPACIO DE TRABAJO</span>
          <h2>{data.farm?.name}</h2>
          <p>
            Cuenta: {email} · Rol:{" "}
            {isOwner ? "Administrador · dueño" : roleLabel(role)}
          </p>
          <p>Moneda: COP · Zona horaria: América/Bogotá</p>
          <p>Proyección de parto: {data.farm?.gestation_days} días</p>
        </div>
        <div className="settings-actions">
          {data.platform_admin && (
            <Button asChild variant="outline">
              <a href="/plataforma">Administrar PorciGestión</a>
            </Button>
          )}
          <Badge>
            <ShieldCheck size={14} />
            Sesión activa
          </Badge>
          {isAdmin && (
            <Button variant="outline" onClick={() => go("administration")}>
              Administración de usuarios
            </Button>
          )}
          <Button variant="outline" onClick={logout}>
            <LogOut size={16} />
            Cerrar sesión
          </Button>
        </div>
      </section>
      {token && <ChangePasswordForm token={token} onChanged={logout} />}
    </>
  );
}
