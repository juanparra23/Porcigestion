"use client";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { useFarm } from "@/frontend/context/farm-context";
import { EventTable } from "@/frontend/features/records/organisms/event-table";
export function CommercePage() {
  const { data, view, filtered } = useFarm();
  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <h2>
            {view === "purchases" ? "Facturas de compra" : "Salida de animales"}
          </h2>
        </div>
        {<EventTable kinds={[view === "purchases" ? "purchase" : "sale"]} />}
      </section>
      <section className="panel mt">
        <div className="panel-heading">
          <h2>{view === "purchases" ? "Proveedores" : "Clientes"}</h2>
        </div>
        <DataTable
          rows={filtered(
            data.contacts.filter(
              (c) =>
                c.kind === (view === "purchases" ? "Proveedor" : "Cliente"),
            ),
          )}
          columns={[
            { key: "name", label: "NOMBRE / RAZÓN SOCIAL" },
            { key: "document", label: "NIT / DOCUMENTO" },
            { key: "phone", label: "TELÉFONO" },
          ]}
        />
      </section>
    </>
  );
}
