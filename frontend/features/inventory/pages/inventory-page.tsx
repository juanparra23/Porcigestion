"use client";
import { dateLabel, money, number } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";

import { useFarm } from "@/frontend/context/farm-context";
export function InventoryPage() {
  const { data, tab, setTab, filtered, label } = useFarm();
  return (
    <>
      <div className="dashboard-tabs small-tabs">
        {["Existencias", "Kardex"].map((t) => (
          <button
            key={t}
            className={(tab || "Existencias") === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <section className="panel">
        {tab === "Kardex" ? (
          <DataTable
            rows={filtered(data.movements)}
            columns={[
              {
                key: "created_at",
                label: "FECHA",
                render: (r) => dateLabel(r.created_at),
              },
              {
                key: "product_id",
                label: "PRODUCTO",
                render: (r) => label("products", r.product_id),
              },
              {
                key: "quantity",
                label: "ENTRA / SALE",
                render: (r) => (
                  <Badge tone={Number(r.quantity) > 0 ? "green" : "orange"}>
                    {Number(r.quantity) > 0 ? "+" : ""}
                    {number(r.quantity, 3)}
                  </Badge>
                ),
              },
              {
                key: "balance",
                label: "SALDO",
                render: (r) => number(r.balance, 3),
              },
              {
                key: "unit_cost",
                label: "COSTO PROMEDIO",
                render: (r) => money(r.unit_cost),
              },
            ]}
          />
        ) : (
          <DataTable
            rows={filtered(data.products)}
            columns={[
              {
                key: "name",
                label: "PRODUCTO",
                render: (r) => <strong>{String(r.name)}</strong>,
              },
              { key: "category", label: "CATEGORÍA" },
              {
                key: "stock",
                label: "EXISTENCIAS",
                render: (r) => `${number(r.stock, 3)} ${r.unit}`,
              },
              {
                key: "minimum",
                label: "MÍNIMO",
                render: (r) => `${number(r.minimum)} ${r.unit}`,
              },
              {
                key: "unit_cost",
                label: "COSTO / UNIDAD",
                render: (r) => money(r.unit_cost),
              },
              {
                key: "expires_on",
                label: "VENCE",
                render: (r) => dateLabel(r.expires_on),
              },
              {
                key: "status",
                label: "ESTADO",
                render: (r) => (
                  <Badge
                    tone={
                      Number(r.stock) <= Number(r.minimum) ? "orange" : "green"
                    }
                  >
                    {Number(r.stock) <= Number(r.minimum)
                      ? "Bajo mínimo"
                      : "Disponible"}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </section>
    </>
  );
}
