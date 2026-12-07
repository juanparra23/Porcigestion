"use client";
import { CalendarDays, Check, ChevronRight, Plus } from "lucide-react";
import { overview } from "@/shared/domain/analytics";
import { dateLabel, today, type Snapshot } from "@/shared/contracts/farm";
import { Badge } from "@/frontend/components/atoms/badge";
export function FarmAgenda({
  data,
  go,
  complete,
  open,
}: {
  data: Snapshot;
  go: (view: string) => void;
  complete: (id: string) => void;
  open: (type: string) => void;
}) {
  const o = overview(data);
  return (
    <section className="panel tasks-panel">
      <div className="panel-heading">
        <div className="title-with-icon">
          <CalendarDays size={20} />
          <div>
            <h2>Lo que viene</h2>
            <p>Tu agenda de los próximos días</p>
          </div>
        </div>
        <button className="text-button" onClick={() => go("calendar")}>
          Ver calendario
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="task-list">
        {o.tasks.slice(0, 4).map((t) => (
          <div className="task-row" key={t.id}>
            <button
              className="task-check"
              aria-label={`Completar ${t.title}`}
              onClick={() => complete(t.id)}
            >
              <Check size={14} />
            </button>
            <div>
              <strong>{String(t.title)}</strong>
              <span>{String(t.kind)}</span>
            </div>
            <Badge
              tone={
                String(t.due_date).slice(0, 10) < today()
                  ? "red"
                  : String(t.due_date).slice(0, 10) === today()
                    ? "orange"
                    : "neutral"
              }
            >
              {String(t.due_date).slice(0, 10) === today()
                ? "Hoy"
                : dateLabel(t.due_date)}
            </Badge>
          </div>
        ))}
        {!o.tasks.length && (
          <div className="empty-inline">
            Tu agenda está al día. Programa una nueva actividad.
          </div>
        )}
      </div>
      <button className="panel-bottom-action" onClick={() => open("task")}>
        <Plus size={16} />
        Programar actividad
      </button>
    </section>
  );
}
