"use client";
import { useState } from "react";
import { ChevronRight, Plus, Check } from "lucide-react";
import { today, dateLabel, type Snapshot } from "@/shared/contracts/farm";
import { Badge } from "@/frontend/components/atoms/badge";

import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
export function CalendarView({
  data,
  complete,
  open,
}: {
  data: Snapshot;
  complete: (id: string) => void;
  open: (p: Record<string, unknown>) => void;
}) {
  const { canRecord } = useFarm();
  const [month, setMonth] = useState(today().slice(0, 7)),
    [selected, setSelected] = useState(today());
  const start = new Date(month + "-01T12:00:00Z");
  const offset = (start.getUTCDay() + 6) % 7;
  const days = new Date(
    start.getUTCFullYear(),
    start.getUTCMonth() + 1,
    0,
  ).getDate();
  const cells = Array.from(
    { length: Math.ceil((days + offset) / 7) * 7 },
    (_, i) => i - offset + 1,
  );
  const tasks = data.tasks.filter(
    (t) => String(t.due_date).slice(0, 10) === selected,
  );
  function move(n: number) {
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 7));
  }
  return (
    <div className="calendar-layout">
      <section className="panel calendar-panel">
        <div className="panel-heading">
          <h2>
            {new Intl.DateTimeFormat("es-CO", {
              month: "long",
              year: "numeric",
            }).format(start)}
          </h2>
          <div className="calendar-controls">
            <Button
              variant="outline"
              size="icon"
              aria-label="Mes anterior"
              onClick={() => move(-1)}
            >
              <ChevronRight size={18} style={{ transform: "rotate(180deg)" }} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMonth(today().slice(0, 7));
                setSelected(today());
              }}
            >
              Hoy
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Mes siguiente"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
        </div>
        <div className="calendar-grid">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <div className="calendar-weekday" key={d}>
              {d}
            </div>
          ))}
          {cells.map((day, i) => {
            const date = `${month}-${String(day).padStart(2, "0")}`;
            const ts = data.tasks.filter(
              (t) => String(t.due_date).slice(0, 10) === date,
            );
            return day < 1 || day > days ? (
              <div className="calendar-blank" key={i} />
            ) : (
              <button
                className={`calendar-day ${date === today() ? "today" : ""} ${date === selected ? "selected" : ""}`}
                onClick={() => setSelected(date)}
                key={i}
              >
                <strong>{day}</strong>
                {ts.slice(0, 2).map((t) => (
                  <span
                    className={
                      t.status === "Completada" ? "task-chip done" : "task-chip"
                    }
                    key={t.id}
                  >
                    {String(t.title)}
                  </span>
                ))}
                {ts.length > 2 && <small>+{ts.length - 2} actividades</small>}
              </button>
            );
          })}
        </div>
      </section>
      <section className="panel calendar-agenda">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">AGENDA DEL DÍA</span>
            <h2>{dateLabel(selected)}</h2>
          </div>
        </div>
        {tasks.map((t) => (
          <div className="agenda-item" key={t.id}>
            <Badge tone={t.status === "Completada" ? "neutral" : "green"}>
              {String(t.kind)}
            </Badge>
            <h3>{String(t.title)}</h3>
            {t.status === "Completada" ? (
              <span className="muted">Completada</span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => complete(t.id)}
                disabled={!canRecord("complete_task")}
              >
                <Check size={15} />
                Completar
              </Button>
            )}
          </div>
        ))}
        {!tasks.length && (
          <div className="empty-inline">No hay actividades para este día.</div>
        )}
        <Button
          variant="ghost"
          onClick={() => open({ due_date: selected })}
          disabled={!canRecord("task")}
        >
          <Plus size={16} />
          Agregar actividad
        </Button>
      </section>
    </div>
  );
}
