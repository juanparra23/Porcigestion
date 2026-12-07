"use client";
import { PiggyBank } from "lucide-react";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";

import { useFarm } from "@/frontend/context/farm-context";
export function AnimalsPage() {
  const { data, setDetail, filtered, label } = useFarm();
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Registro individual de animales</h2>
        <Badge tone="neutral">{filtered(data.animals).length} registros</Badge>
      </div>
      <DataTable
        rows={filtered(data.animals)}
        onRow={(r) => setDetail({ kind: "animal", row: r })}
        columns={[
          {
            key: "tag",
            label: "IDENTIDAD / CHAPETA",
            render: (r) => (
              <strong className="lot-code">
                <PiggyBank size={18} />
                {String(r.tag)}
              </strong>
            ),
          },
          { key: "category", label: "CATEGORÍA" },
          { key: "breed", label: "RAZA / LÍNEA" },
          {
            key: "status",
            label: "ESTADO",
            render: (r) => (
              <Badge
                tone={
                  r.status === "Lactante"
                    ? "orange"
                    : r.status === "Gestante"
                      ? "green"
                      : "neutral"
                }
              >
                {String(r.status)}
              </Badge>
            ),
          },
          { key: "parity", label: "N.º PARTOS" },
          {
            key: "corral_id",
            label: "CORRAL",
            render: (r) => label("corrals", r.corral_id),
          },
        ]}
      />
    </section>
  );
}
