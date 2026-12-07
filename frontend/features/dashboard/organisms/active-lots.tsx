"use client";
import { PiggyBank, ChevronRight } from "lucide-react";
import { lotStats } from "@/shared/domain/analytics";
import { number, type Snapshot, type Row } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";
export function ActiveLots({
  data,
  go,
  detail,
}: {
  data: Snapshot;
  go: (view: string) => void;
  detail: (row: Row) => void;
}) {
  return (
    <section className="panel lots-panel">
      <div className="panel-heading">
        <div>
          <h2>Lotes en producción</h2>
          <p>El seguimiento que convierte registros en resultados</p>
        </div>
        <button className="text-button" onClick={() => go("lots")}>
          Ver todos los lotes
          <ChevronRight size={16} />
        </button>
      </div>
      <DataTable
        rows={data.lots.filter((l) => Number(l.current_count) > 0).slice(0, 4)}
        onRow={detail}
        columns={[
          {
            key: "code",
            label: "LOTE",
            render: (r) => (
              <span className="lot-code">
                <span className="table-icon">
                  <PiggyBank size={16} />
                </span>
                {String(r.code)}
              </span>
            ),
          },
          {
            key: "stage",
            label: "ETAPA",
            render: (r) => (
              <Badge
                tone={
                  r.stage === "Ceba"
                    ? "green"
                    : r.stage === "Levante"
                      ? "blue"
                      : "sage"
                }
              >
                {String(r.stage)}
              </Badge>
            ),
          },
          {
            key: "corral",
            label: "CORRAL",
            render: (r) =>
              String(
                data.corrals.find((c) => c.id === r.corral_id)?.code || "—",
              ),
          },
          {
            key: "current_count",
            label: "ANIMALES",
            render: (r) => number(r.current_count),
          },
          {
            key: "average",
            label: "PESO PROMEDIO",
            render: (r) => `${number(lotStats(r, data.events).average, 1)} kg`,
          },
          {
            key: "conversion",
            label: "CONVERSIÓN",
            render: (r) =>
              lotStats(r, data.events).conversion
                ? number(lotStats(r, data.events).conversion, 2)
                : "—",
          },
          {
            key: "action",
            label: "",
            render: (r) => (
              <button
                className="row-more"
                aria-label={`Ver lote ${r.code}`}
                onClick={() => detail(r)}
              >
                <ChevronRight size={18} />
              </button>
            ),
          },
        ]}
      />
    </section>
  );
}
