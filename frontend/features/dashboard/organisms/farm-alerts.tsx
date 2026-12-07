"use client";
import { ChevronRight, CircleAlert } from "lucide-react";
import { overview } from "@/shared/domain/analytics";
import {
  addDays,
  dateLabel,
  number,
  type Snapshot,
} from "@/shared/contracts/farm";
import { useCurrentDate } from "@/frontend/hooks/use-current-date";
export function FarmAlerts({
  data,
  go,
}: {
  data: Snapshot;
  go: (view: string) => void;
}) {
  const o = overview(data);
  const currentDate = useCurrentDate();
  const expirationLimit = currentDate ? addDays(currentDate, 15) : null;
  const alerts = [
    ...o.lowStock.map((p) => ({
      title: `${p.name}`,
      body: `Quedan ${number(p.stock)} ${p.unit} · mínimo ${number(p.minimum)} ${p.unit}`,
      type: "Bodega",
      go: "inventory",
    })),
    ...data.products
      .filter(
        (p) =>
          expirationLimit &&
          p.expires_on &&
          String(p.expires_on).slice(0, 10) <= expirationLimit,
      )
      .map((p) => ({
        title: `Próximo vencimiento`,
        body: `${p.name} · ${dateLabel(p.expires_on)}`,
        type: "Sanidad",
        go: "health",
      })),
  ];
  return (
    <section className="panel alerts-panel">
      <div className="panel-heading">
        <div className="title-with-icon">
          <CircleAlert size={20} />
          <div>
            <h2>Requiere tu atención</h2>
            <p>Anticiparte hace la diferencia</p>
          </div>
        </div>
        <span className="count-bubble">{alerts.length}</span>
      </div>
      <div className="alert-list">
        {alerts.slice(0, 3).map((a, i) => (
          <button key={i} className="alert-card" onClick={() => go(a.go)}>
            <div className="alert-symbol">
              <CircleAlert size={18} />
            </div>
            <div>
              <strong>{a.title}</strong>
              <p>{a.body}</p>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
        {!alerts.length && (
          <div className="empty-inline">
            No hay alertas de existencias o vencimientos.
          </div>
        )}
      </div>
    </section>
  );
}
