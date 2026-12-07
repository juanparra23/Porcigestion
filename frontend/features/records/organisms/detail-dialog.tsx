"use client";
import { useState } from "react";
import { Plus, Printer } from "lucide-react";
import { forms } from "@/frontend/features/records/config/forms";
import { lotStats, sum } from "@/shared/domain/analytics";
import {
  addDays,
  dateLabel,
  money,
  number,
  type Snapshot,
  type Row,
} from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/frontend/components/molecules/dialog";
import { Button } from "@/frontend/components/atoms/button";
import { eventNames } from "@/frontend/config/content";
import { useFarm } from "@/frontend/context/farm-context";
import { CorrectionDialog } from "./correction-dialog";
export function DetailDialog({
  detail,
  data,
  close,
  label,
  open,
}: {
  detail: { kind: string; row: Row };
  data: Snapshot;
  close: () => void;
  label: (
    key: "lots" | "animals" | "products" | "corrals" | "contacts",
    id: unknown,
  ) => string;
  open: (type: string) => void;
}) {
  const { canRecord, isAdmin } = useFarm();
  const [correcting, setCorrecting] = useState(false);
  const { kind, row } = detail;
  const stats = kind === "lot" ? lotStats(row, data.events) : null;
  const events = data.events.filter((e) =>
    kind === "lot" ? e.lot_id === row.id : e.animal_id === row.id,
  );
  const [tab, setTab] = useState("Resumen");
  const weeks = stats
    ? Array.from({ length: Math.ceil(stats.days / 7) }, (_, i) => {
        const from = addDays(String(row.start_date).slice(0, 10), i * 7);
        const to = addDays(from, 6);
        const es = events.filter(
          (e) =>
            String(e.date).slice(0, 10) >= from &&
            String(e.date).slice(0, 10) <= to,
        );
        return {
          id: String(i),
          week: i + 1,
          date: from,
          feed: sum(
            es.filter((e) => e.kind === "feed"),
            "quantity",
          ),
          mortality: sum(
            es.filter((e) => e.kind === "mortality"),
            "quantity",
          ),
        };
      })
    : [];
  return correcting && typeof row.request_id === "string" ? (
    <CorrectionDialog
      operationId={row.request_id}
      close={() => {
        setCorrecting(false);
        close();
      }}
    />
  ) : (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="detail-dialog">
        <div className="modal-heading">
          <span className="eyebrow">
            {kind === "lot"
              ? "PLANILLA DEL LOTE"
              : kind === "animal"
                ? "TARJETA INDIVIDUAL"
                : "DETALLE DEL REGISTRO"}
          </span>
          <DialogTitle>
            {String(
              row.code || row.tag || eventNames[String(row.kind)] || "Registro",
            )}
          </DialogTitle>
          <DialogDescription>
            {kind === "event"
              ? `${dateLabel(row.date)} · ${label(row.lot_id ? "lots" : "animals", row.lot_id || row.animal_id)}`
              : `${row.stage || row.category} · Corral ${label("corrals", row.corral_id)}`}
          </DialogDescription>
        </div>
        {kind === "event" ? (
          <dl className="event-details">
            {Object.entries((row.details as Record<string, unknown>) || {})
              .filter(([k]) => !k.endsWith("_id"))
              .map(([k, v]) => (
                <div key={k}>
                  <dt>
                    {Object.values(forms)
                      .flatMap((f) => f.fields)
                      .find((f) => f.key === k)?.label || k}
                  </dt>
                  <dd>
                    {typeof v === "object" ? JSON.stringify(v) : String(v)}
                  </dd>
                </div>
              ))}
          </dl>
        ) : (
          <>
            <div className="dashboard-tabs small-tabs">
              {(kind === "lot"
                ? ["Resumen", "Consumo semanal", "Historial"]
                : ["Resumen", "Historial"]
              ).map((t) => (
                <button
                  key={t}
                  className={t === tab ? "active" : ""}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Resumen" && stats ? (
              <>
                <div className="detail-metrics">
                  {[
                    ["N.º inicial", number(row.initial_count)],
                    ["Saldo de animales", number(row.current_count)],
                    [
                      "Peso inicial total",
                      `${number(row.initial_weight, 1)} kg`,
                    ],
                    [
                      "Último peso total",
                      `${number(row.current_weight, 1)} kg`,
                    ],
                    ["Peso promedio", `${number(stats.average, 2)} kg`],
                    ["Días de permanencia", number(stats.days)],
                    ["Ganancia total lote", `${number(stats.gain, 1)} kg`],
                    ["Consumo total lote", `${number(stats.feed, 1)} kg`],
                    [
                      "Índice de conversión",
                      stats.conversion ? number(stats.conversion, 2) : "—",
                    ],
                    ["Muertes registradas", number(stats.mortality)],
                    ["Alimento", money(row.feed_cost)],
                    ["Otros costos", money(row.other_cost)],
                    ["Costo total asignado", money(stats.cost)],
                    ["Ingresos por salidas", money(row.revenue)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <span>{k}</span>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                <p className="footnote">
                  Ganancia del lote = peso actual + peso de salidas − peso
                  inicial, ajustado por adopciones. El último peso depende de
                  los pesajes registrados. Los costos corresponden a lo asignado
                  al lote.
                </p>
              </>
            ) : tab === "Resumen" ? (
              <div className="detail-metrics">
                {[
                  "sex",
                  "breed",
                  "category",
                  "status",
                  "parity",
                  "born_on",
                ].map((k) => (
                  <div key={k}>
                    <span>
                      {
                        {
                          sex: "Sexo",
                          breed: "Raza",
                          category: "Categoría",
                          status: "Estado",
                          parity: "Partos",
                          born_on: "Nacimiento",
                        }[k]
                      }
                    </span>
                    <strong>{String(row[k] || "—")}</strong>
                  </div>
                ))}
              </div>
            ) : tab === "Consumo semanal" ? (
              <DataTable
                rows={weeks}
                columns={[
                  { key: "week", label: "SEMANA N.º" },
                  {
                    key: "date",
                    label: "DESDE",
                    render: (r) => dateLabel(r.date),
                  },
                  {
                    key: "feed",
                    label: "CONSUMO (KG)",
                    render: (r) => number(r.feed, 2),
                  },
                  { key: "mortality", label: "MORTALIDAD" },
                ]}
              />
            ) : (
              <DataTable
                rows={events}
                columns={[
                  {
                    key: "date",
                    label: "FECHA",
                    render: (r) => dateLabel(r.date),
                  },
                  {
                    key: "kind",
                    label: "OPERACIÓN",
                    render: (r) => eventNames[String(r.kind)],
                  },
                  { key: "quantity", label: "CANTIDAD" },
                  { key: "weight", label: "PESO" },
                  { key: "notes", label: "OBSERVACIONES" },
                ]}
              />
            )}
            <div className="detail-actions">
              {(kind === "lot"
                ? [
                    ["feed", "Alimento"],
                    ["weight", "Pesaje"],
                    ["mortality", "Mortalidad"],
                  ]
                : [
                    ["service", "Servicio"],
                    ["farrowing", "Parto"],
                    ["treatment", "Aplicación"],
                  ]
              )
                .filter(([type]) => canRecord(type))
                .map(([type, text]) => (
                  <Button
                    key={type}
                    variant="outline"
                    size="sm"
                    onClick={() => open(type)}
                  >
                    <Plus size={15} />
                    {text}
                  </Button>
                ))}
            </div>
          </>
        )}
        <div className="modal-footer">
          {kind === "event" &&
            isAdmin &&
            typeof row.request_id === "string" && (
              <Button variant="outline" onClick={() => setCorrecting(true)}>
                Anular / corregir
              </Button>
            )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer size={16} />
            Imprimir / PDF
          </Button>
          <Button onClick={close}>Cerrar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
