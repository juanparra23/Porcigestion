"use client";
import { Wheat } from "lucide-react";
import { sum } from "@/shared/domain/analytics";
import { money, number } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { useFarm } from "@/frontend/context/farm-context";
import { useEventColumns } from "@/frontend/features/records/organisms/event-table";
export function FeedingPage() {
  const { data, setDetail, filtered, label } = useFarm();
  const eventColumns = useEventColumns();
  return (
    <>
      <div className="info-strip">
        <Wheat size={20} />
        <p>
          Registra el consumo en kilogramos. Cada suministro actualiza las
          existencias, el Kardex y el costo de alimento del lote.
        </p>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Control de concentrado</h2>
          <strong>
            {number(
              sum(
                filtered(data.events.filter((e) => e.kind === "feed")),
                "quantity",
              ),
              1,
            )}{" "}
            kg registrados
          </strong>
        </div>
        <DataTable
          rows={filtered(data.events.filter((e) => e.kind === "feed"))}
          onRow={(r) => setDetail({ kind: "event", row: r })}
          columns={[
            ...eventColumns.slice(0, 1),
            {
              key: "lot_id",
              label: "LOTE",
              render: (r) => label("lots", r.lot_id),
            },
            {
              key: "product_id",
              label: "CONCENTRADO",
              render: (r) => label("products", r.product_id),
            },
            {
              key: "quantity",
              label: "CONSUMO (KG)",
              render: (r) => number(r.quantity, 2),
            },
            {
              key: "amount",
              label: "COSTO ASIGNADO",
              render: (r) => money(r.amount),
            },
            eventColumns[4],
          ]}
        />
      </section>
    </>
  );
}
