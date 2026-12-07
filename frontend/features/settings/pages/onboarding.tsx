"use client";
import { Sprout, RefreshCw } from "lucide-react";
import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
export function Onboarding() {
  const { token, load, data } = useFarm();
  return (
    <section className="onboarding panel">
      <span className="onboarding-icon">
        <Sprout size={45} />
      </span>
      <span className="eyebrow">BIENVENIDO A PORCIGESTIÓN</span>
      <h1>Tu cuenta aún no tiene una granja asignada.</h1>
      <p>
        El administrador debe agregarte a su granja como trabajador. Cuando te
        asigne acceso podrás registrar nacimientos, animales y movimientos de
        los lotes y corrales.
      </p>
      <Button variant="ghost" onClick={() => token && load(token)}>
        <RefreshCw size={16} />
        Ya me agregaron, actualizar
      </Button>
      {data.platform_admin && (
        <Button asChild>
          <a href="/plataforma">Administrar PorciGestión</a>
        </Button>
      )}
    </section>
  );
}
