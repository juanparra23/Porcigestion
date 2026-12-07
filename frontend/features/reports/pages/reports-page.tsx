"use client";
import { useState } from "react";
import { Download, ClipboardList } from "lucide-react";
import { lotStats } from "@/shared/domain/analytics";
import { exportCsv } from "@/frontend/services/export-csv";

import {
  dateLabel,
  money,
  number,
  type Snapshot,
  type Row,
} from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Button } from "@/frontend/components/atoms/button";
import { eventNames } from "@/frontend/config/content";
const sheets = [
  "Análisis de eficiencia",
  "Registro de levante y ceba de cerdos",
  "Control gestación y maternidad",
  "Control de alimento y nacimiento",
  "Registro individual de hembras de reemplazo",
  "Salida de animales",
  "Mortalidad de lechones precebos",
  "Mortalidad de lechones lactantes",
  "Fallas reproductivas",
  "Control de concentrado",
  "Control productivo y reproductivo",
  "Registro precebo",
  "Plan vacunal",
];
export function Reports({
  data,
  filtered,
  detail,
}: {
  data: Snapshot;
  filtered: (r: Row[]) => Row[];
  detail: (r: Row) => void;
}) {
  const [sheet, setSheet] = useState(sheets[0]);
  const kinds: Record<string, string[]> = {
    [sheets[2]]: ["farrowing", "adoption", "temperature", "weaning"],
    [sheets[3]]: ["birth", "feed"],
    [sheets[4]]: ["heat", "treatment"],
    [sheets[5]]: ["sale", "failure"],
    [sheets[6]]: ["mortality"],
    [sheets[7]]: ["mortality"],
    [sheets[8]]: ["failure"],
    [sheets[9]]: ["feed", "purchase"],
    [sheets[10]]: ["service", "diagnosis", "farrowing", "weaning"],
    [sheets[12]]: ["treatment"],
  };
  const rows = filtered(
    data.events.filter((e) => (kinds[sheet] || []).includes(String(e.kind))),
  ).filter((e) =>
    sheet === sheets[7]
      ? ((e.details as Record<string, unknown>)?.stage_at_event ||
          data.lots.find((l) => l.id === e.lot_id)?.stage) === "Lactancia"
      : sheet === sheets[6]
        ? ((e.details as Record<string, unknown>)?.stage_at_event ||
            data.lots.find((l) => l.id === e.lot_id)?.stage) === "Precebo"
        : true,
  );
  const isLots = [sheets[0], sheets[1], sheets[11]].includes(sheet);
  return (
    <>
      <div className="report-selector">
        <label>
          Planilla de la granja
          <select value={sheet} onChange={(e) => setSheet(e.target.value)}>
            {sheets.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          onClick={() => exportCsv(isLots ? data.lots : rows, sheet)}
        >
          <Download size={17} />
          Exportar esta planilla
        </Button>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{data.farm?.name}</span>
            <h2>{sheet}</h2>
          </div>
          <ClipboardList size={22} />
        </div>
        {isLots ? (
          <DataTable
            rows={data.lots.filter(
              (l) => sheet !== sheets[11] || l.stage === "Precebo",
            )}
            onRow={detail}
            columns={[
              { key: "code", label: "LOTE" },
              { key: "stage", label: "ETAPA" },
              { key: "current_count", label: "SALDO" },
              {
                key: "feed",
                label: "CONSUMO TOTAL (KG)",
                render: (r) => number(lotStats(r, data.events).feed, 1),
              },
              {
                key: "gain",
                label: "GANANCIA LOTE (KG)",
                render: (r) => number(lotStats(r, data.events).gain, 1),
              },
              {
                key: "conversion",
                label: "ÍNDICE CONVERSIÓN",
                render: (r) =>
                  lotStats(r, data.events).conversion
                    ? number(lotStats(r, data.events).conversion, 2)
                    : "—",
              },
              {
                key: "cost",
                label: "COSTO TOTAL",
                render: (r) => money(lotStats(r, data.events).cost),
              },
            ]}
          />
        ) : (
          <DataTable
            rows={rows}
            columns={[
              { key: "date", label: "FECHA", render: (r) => dateLabel(r.date) },
              {
                key: "kind",
                label: "REGISTRO",
                render: (r) => eventNames[String(r.kind)],
              },
              { key: "quantity", label: "CANTIDAD" },
              { key: "weight", label: "PESO (KG)" },
              { key: "notes", label: "OBSERVACIONES" },
            ]}
          />
        )}
      </section>
      <p className="footnote">
        Conservamos los nombres de los formatos físicos. Selecciona un lote para
        consultar eficiencia, consumo por semana, salidas y costos. Los detalles
        de cada evento conservan los campos registrados.
      </p>
    </>
  );
}
