"use client";
import { useState } from "react";
import { sum } from "@/shared/domain/analytics";
import { money, number, today, type Snapshot } from "@/shared/contracts/farm";
export function FinancialChart({ data }: { data: Snapshot }) {
  const [chart, setChart] = useState("6 meses");
  const [hover, setHover] = useState<number | null>(null);
  const now = new Date(today() + "T12:00:00Z");
  const count = chart === "3 meses" ? 3 : 6;
  const months = Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - (count - 1 - i));
    const key = d.toISOString().slice(0, 7);
    const rows = data.ledger.filter((l) => String(l.date).startsWith(key));
    return {
      label: new Intl.DateTimeFormat("es-CO", { month: "short" })
        .format(d)
        .replace(".", ""),
      income: sum(
        rows.filter((l) => l.direction === "Ingreso"),
        "amount",
      ),
      expense: sum(
        rows.filter((l) => l.direction === "Egreso"),
        "amount",
      ),
    };
  });
  const max = Math.max(
    1000000,
    ...months.flatMap((m) => [m.income, m.expense]),
  );
  return (
    <section className="panel financial-panel">
      <div className="panel-heading">
        <div>
          <h2>La granja en números</h2>
          <p>Ingresos y egresos de tu operación</p>
        </div>
        <select
          aria-label="Periodo del gráfico"
          className="compact-select"
          value={chart}
          onChange={(e) => setChart(e.target.value)}
        >
          <option>6 meses</option>
          <option>3 meses</option>
        </select>
      </div>
      <div className="financial-summary">
        <strong>{money(months.reduce((s, m) => s + m.income, 0))}</strong>
        <span>ingresos en el periodo</span>
      </div>
      <div className="chart-wrap">
        <div className="chart-y">
          {[1, 0.75, 0.5, 0.25, 0].map((n) => (
            <span key={n}>{number((max * n) / 1000000, 1)} M</span>
          ))}
        </div>
        <div className="bar-chart">
          <div className="chart-grid">
            {[1, 2, 3, 4, 5].map((x) => (
              <div key={x} />
            ))}
          </div>
          <div className="chart-bars">
            {months.map((m, i) => (
              <button
                key={i}
                className="bar-group"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${m.label}: ingresos ${money(m.income)}, egresos ${money(m.expense)}`}
              >
                <span className="bar-pair">
                  <span
                    style={{
                      height: `${(m.income / max) * 100}%`,
                    }}
                    className="bar income"
                  />
                  <span
                    style={{
                      height: `${(m.expense / max) * 100}%`,
                    }}
                    className="bar expense"
                  />
                </span>
                <span className="bar-label">{m.label}</span>
                {hover === i && (
                  <span className="chart-tooltip">
                    Ingresos {money(m.income)}
                    <br />
                    Egresos {money(m.expense)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-legend">
        <span>
          <i className="legend-green" />
          Ingresos
        </span>
        <span>
          <i className="legend-sage" />
          Egresos
        </span>
        <span className="currency-label">Valores en pesos colombianos</span>
      </div>
    </section>
  );
}
