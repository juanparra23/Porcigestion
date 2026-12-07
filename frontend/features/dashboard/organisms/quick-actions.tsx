"use client";
import { Wheat, HeartPulse, Weight, ClipboardList } from "lucide-react";
export function QuickActions({ open }: { open: (type: string) => void }) {
  return (
    <section className="quick-strip">
      <div>
        <span className="quick-icon">
          <ClipboardList size={22} />
        </span>
        <div>
          <strong>Menos papel. Más control.</strong>
          <p>Registra lo que sucede, justo cuando sucede.</p>
        </div>
      </div>
      <div className="quick-buttons">
        <button onClick={() => open("feed")}>
          <Wheat size={17} />
          Alimento
        </button>
        <button onClick={() => open("weight")}>
          <Weight size={17} />
          Pesaje
        </button>
        <button onClick={() => open("mortality")}>
          <HeartPulse size={17} />
          Mortalidad
        </button>
      </div>
    </section>
  );
}
