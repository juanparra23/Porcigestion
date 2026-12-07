"use client";
import { Layers3 } from "lucide-react";
import { overview, sum } from "@/shared/domain/analytics";
import { number, type Snapshot } from "@/shared/contracts/farm";
export function PopulationDistribution({ data }: { data: Snapshot }) {
  const o = overview(data);
  const distribution = [
    { name: "Precebo", color: "#a9c89a" },
    { name: "Levante", color: "#4c8b65" },
    { name: "Ceba", color: "#174d37" },
    { name: "Reproducción", color: "#deb66e" },
  ].map((s) => ({
    ...s,
    value:
      s.name === "Reproducción"
        ? o.females +
          sum(
            data.lots.filter((l) => l.stage === "Lactancia"),
            "current_count",
          )
        : sum(
            data.lots.filter((l) => l.stage === s.name),
            "current_count",
          ),
  }));
  const distTotal = distribution.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  return (
    <section className="panel population-panel">
      <div className="panel-heading">
        <div>
          <h2>Así está tu población</h2>
          <p>Distribución por etapa productiva</p>
        </div>
        <Layers3 size={19} className="muted" />
      </div>
      <div className="donut-wrap">
        <svg
          viewBox="0 0 180 180"
          aria-label="Distribución de población"
          role="img"
        >
          <circle
            cx="90"
            cy="90"
            r="66"
            fill="none"
            stroke="#edf0ec"
            strokeWidth="21"
          />
          {distribution.map((s) => {
            const circumference = 2 * Math.PI * 66;
            const len = (s.value / distTotal) * circumference;
            const off = offset;
            offset += len;
            return (
              <circle
                key={s.name}
                cx="90"
                cy="90"
                r="66"
                fill="none"
                stroke={s.color}
                strokeWidth="21"
                strokeDasharray={`${Math.max(0, len - 3)} ${circumference}`}
                strokeDashoffset={-off}
                transform="rotate(-90 90 90)"
              />
            );
          })}
          <text x="90" y="87" textAnchor="middle" className="donut-total">
            {number(o.population)}
          </text>
          <text x="90" y="108" textAnchor="middle" className="donut-sub">
            animales
          </text>
        </svg>
      </div>
      <div className="distribution-list">
        {distribution.map((s) => (
          <div key={s.name}>
            <span>
              <i style={{ background: s.color }} />
              {s.name}
            </span>
            <strong>
              {number(s.value)}
              <small>{number((s.value / distTotal) * 100)}%</small>
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}
