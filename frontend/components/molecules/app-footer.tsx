"use client";
import { Sprout } from "lucide-react";
import { useFarm } from "@/frontend/context/farm-context";
export function AppFooter() {
  const { loading, error } = useFarm();
  return (
    <footer className="main-footer">
      <span>
        <Sprout size={14} />
        PorciGestión<span className="footer-dot">·</span>Tu granja, bajo
        control.
      </span>
      <span>
        {error
          ? "Información pendiente de actualizar"
          : loading
            ? "Actualizando registros…"
            : "Registros de tu granja"}
      </span>
    </footer>
  );
}
