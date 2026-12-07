import { FarmApp } from "@/frontend/app/farm-app";
import { Suspense } from "react";
export default function Home() {
  return (
    <Suspense
      fallback={<div className="loading-state">Cargando PorciGestión…</div>}
    >
      <FarmApp />
    </Suspense>
  );
}
