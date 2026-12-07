"use client";
import { sum } from "@/shared/domain/analytics";
import { dateLabel, money } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";

import { useFarm } from "@/frontend/context/farm-context";
export function FinancePage() {
  const { data, filtered, pending } = useFarm();
  return (
    <>
      <div className="stage-cards">
        {[
          [
            "Ingresos registrados",
            sum(
              filtered(data.ledger.filter((l) => l.direction === "Ingreso")),
              "amount",
            ),
          ],
          [
            "Egresos registrados",
            sum(
              filtered(data.ledger.filter((l) => l.direction === "Egreso")),
              "amount",
            ),
          ],
          [
            "Cuentas por cobrar",
            pending
              .filter((l) => l.direction === "Ingreso")
              .reduce((s, l) => s + Number(l.amount) - Number(l.paid), 0),
          ],
          [
            "Cuentas por pagar",
            pending
              .filter((l) => l.direction === "Egreso")
              .reduce((s, l) => s + Number(l.amount) - Number(l.paid), 0),
          ],
        ].map(([name, value]) => (
          <div className="stage-card finance-stat" key={String(name)}>
            <span>{name}</span>
            <strong>{money(value)}</strong>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Movimientos y cuentas</h2>
        </div>
        <DataTable
          rows={filtered(data.ledger)}
          columns={[
            {
              key: "date",
              label: "FECHA",
              render: (r) => dateLabel(r.date),
            },
            {
              key: "direction",
              label: "TIPO",
              render: (r) => (
                <Badge tone={r.direction === "Ingreso" ? "green" : "orange"}>
                  {String(r.direction)}
                </Badge>
              ),
            },
            { key: "category", label: "CONCEPTO" },
            {
              key: "amount",
              label: "VALOR",
              render: (r) => money(r.amount),
            },
            {
              key: "paid",
              label: "PAGADO / COBRADO",
              render: (r) => money(r.paid),
            },
            {
              key: "balance",
              label: "SALDO",
              render: (r) => money(Number(r.amount) - Number(r.paid)),
            },
            {
              key: "due_date",
              label: "VENCIMIENTO",
              render: (r) => dateLabel(r.due_date),
            },
          ]}
        />
      </section>
      <p className="footnote">
        El balance de caja y los costos asignados a los lotes tienen bases
        diferentes. Los costos de consumo provienen del inventario comprado y no
        se vuelven a registrar como un egreso.
      </p>
    </>
  );
}
