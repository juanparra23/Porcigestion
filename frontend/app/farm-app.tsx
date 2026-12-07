"use client";
import { FarmProvider } from "@/frontend/context/farm-context";
import { FarmTemplate } from "@/frontend/components/templates/farm-template";

export function FarmApp() {
  return (
    <FarmProvider>
      <FarmTemplate />
    </FarmProvider>
  );
}
