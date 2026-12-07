"use client";
import { dateLabel, number } from "@/shared/contracts/farm";
import {
  DataTable,
  type Column,
} from "@/frontend/components/organisms/data-table";
import { useFarm } from "@/frontend/context/farm-context";
import { eventNames } from "@/frontend/config/content";
export function useEventColumns() {
  const { label } = useFarm();
  const eventColumns: Column[] = [
    { key: "date", label: "FECHA", render: (r) => dateLabel(r.date) },
    {
      key: "kind",
      label: "REGISTRO",
      render: (r) => (
        <strong>{eventNames[String(r.kind)] || String(r.kind)}</strong>
      ),
    },
    {
      key: "target",
      label: "LOTE / ANIMAL",
      render: (r) =>
        r.lot_id ? label("lots", r.lot_id) : label("animals", r.animal_id),
    },
    {
      key: "quantity",
      label: "CANTIDAD",
      render: (r) => (Number(r.quantity) ? number(r.quantity, 3) : "—"),
    },
    {
      key: "notes",
      label: "OBSERVACIONES",
      render: (r) => (
        <span className="cell-notes">{String(r.notes || "—")}</span>
      ),
    },
  ];
  return eventColumns;
}
export function EventTable({ kinds }: { kinds: string[] }) {
  const { data, filtered, setDetail } = useFarm();
  const eventColumns = useEventColumns();
  return (
    <DataTable
      rows={filtered(data.events.filter((e) => kinds.includes(String(e.kind))))}
      columns={eventColumns}
      onRow={(row) => setDetail({ kind: "event", row })}
    />
  );
}
