"use client";
import { lotStats, sum } from "@/shared/domain/analytics";
import { dateLabel, money, number } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";

import { useFarm } from "@/frontend/context/farm-context";
export function LotsPage() {
  const { data, setDetail, tab, setTab, filtered, label, activeLots } =
    useFarm();
  return (
    <>
      <div className="stage-cards">
        {["Precebo", "Levante", "Ceba", "Lactancia"].map((s) => (
          <button
            key={s}
            className={tab === s ? "stage-card selected" : "stage-card"}
            onClick={() => setTab(tab === s ? "" : s)}
          >
            <span>{s}</span>
            <strong>
              {number(
                sum(
                  activeLots.filter((l) => l.stage === s),
                  "current_count",
                ),
              )}
            </strong>
            <small>
              animales · {activeLots.filter((l) => l.stage === s).length} lotes
            </small>
          </button>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Registro de precebo, levante y ceba</h2>
          <Badge tone="neutral">Selecciona un lote para ver su planilla</Badge>
        </div>
        <DataTable
          rows={filtered(data.lots.filter((l) => !tab || l.stage === tab))}
          onRow={(r) => setDetail({ kind: "lot", row: r })}
          columns={[
            {
              key: "code",
              label: "LOTE",
              render: (r) => <strong>{String(r.code)}</strong>,
            },
            {
              key: "stage",
              label: "ETAPA",
              render: (r) => <Badge>{String(r.stage)}</Badge>,
            },
            {
              key: "corral_id",
              label: "CORRAL",
              render: (r) => label("corrals", r.corral_id),
            },
            { key: "initial_count", label: "N.º INICIAL" },
            { key: "current_count", label: "SALDO CERDOS" },
            {
              key: "average",
              label: "PESO PROMEDIO",
              render: (r) =>
                `${number(lotStats(r, data.events).average, 2)} kg`,
            },
            {
              key: "start_date",
              label: "FECHA INICIAL",
              render: (r) => dateLabel(r.start_date),
            },
            {
              key: "cost",
              label: "COSTO ASIGNADO",
              render: (r) => money(lotStats(r, data.events).cost),
            },
          ]}
        />
      </section>
      <section className="panel mt">
        <div className="panel-heading">
          <h2>Áreas productivas</h2>
        </div>
        <DataTable
          rows={data.areas || []}
          columns={[
            { key: "name", label: "ÁREA" },
            { key: "stage", label: "ETAPA" },
            {
              key: "population",
              label: "ANIMALES",
              render: (area) =>
                sum(
                  activeLots.filter((lot) =>
                    data.corrals.some(
                      (corral) =>
                        corral.id === lot.corral_id &&
                        corral.area_id === area.id,
                    ),
                  ),
                  "current_count",
                ),
            },
          ]}
        />
      </section>
      <section className="panel mt">
        <div className="panel-heading">
          <h2>Módulos y corrales</h2>
        </div>
        <DataTable
          rows={filtered(data.corrals)}
          columns={[
            { key: "code", label: "CORRAL" },
            { key: "stage", label: "ETAPA" },
            { key: "capacity", label: "CAPACIDAD" },
            {
              key: "used",
              label: "OCUPACIÓN",
              render: (r) =>
                `${
                  sum(
                    data.lots.filter((l) => l.corral_id === r.id),
                    "current_count",
                  ) +
                  data.animals.filter(
                    (a) =>
                      a.corral_id === r.id &&
                      !a.lot_id &&
                      !["Muerte", "Descarte"].includes(String(a.status)),
                  ).length
                } / ${r.capacity}`,
            },
          ]}
        />
      </section>
    </>
  );
}
