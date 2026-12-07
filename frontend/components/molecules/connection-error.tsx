"use client";
import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
export function ConnectionError() {
  const { token, error, load } = useFarm();
  return (
    <div className="connection-error" role="alert">
      <strong>No pudimos cargar tu granja.</strong>
      <p>{error}</p>
      <Button variant="outline" size="sm" onClick={() => token && load(token)}>
        Reintentar
      </Button>
    </div>
  );
}
