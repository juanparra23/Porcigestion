"use client";
import { Plus } from "lucide-react";
import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
import { titles, actions } from "@/frontend/config/content";
export function ModuleWelcome() {
  const { view, canRecord, open } = useFarm();
  return (
    <section className="welcome module-welcome">
      <div>
        <div className="eyebrow">
          {view === "settings"
            ? "MI GRANJA"
            : "PORCIGESTIÓN · GESTIÓN INTEGRAL"}
        </div>
        <h1>{titles[view]?.[0]}</h1>
        <p>{titles[view]?.[1]}</p>
      </div>
      {actions[view]?.[0] && canRecord(actions[view][0][0]) && (
        <Button onClick={() => open(actions[view][0][0])}>
          <Plus size={18} />
          {actions[view][0][1]}
        </Button>
      )}
    </section>
  );
}
