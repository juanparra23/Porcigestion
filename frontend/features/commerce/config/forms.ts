import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  field,
  date,
  lot,
  qty,
  kg,
  notes,
} from "@/frontend/features/records/config/fields";

export const commerceForms: Record<string, FormSpec> = {
  contact: {
    title: "Nuevo contacto",
    description: "Directorio de clientes y proveedores.",
    fields: [
      field("name", "Nombre / razón social"),
      field("kind", "Tipo", {
        type: "select",
        options: ["Cliente", "Proveedor"],
      }),
      field("document", "NIT / documento", { optional: true }),
      field("phone", "Teléfono", { optional: true }),
    ],
  },
  sale: {
    title: "Salida de animales / venta",
    description:
      "Descuenta población y registra el ingreso y la cuenta por cobrar.",
    fields: [
      date,
      lot,
      qty,
      kg,
      field("unit_price", "Precio por kilogramo (COP)", {
        type: "number",
        min: 0.01,
      }),
      field("contact_id", "Cliente", { type: "select", source: "clients" }),
      field("destination", "Destino"),
      field("paid", "Abono recibido (COP)", {
        type: "number",
        min: 0,
        value: 0,
      }),
      field("due_date", "Fecha de vencimiento", {
        type: "date",
        optional: true,
      }),
      notes,
    ],
  },
  purchase: {
    title: "Registrar compra",
    description:
      "Una factura puede incluir varios productos. Actualiza existencias, costo promedio y cuentas por pagar.",
    fields: [
      date,
      field("invoice", "Número de factura"),
      field("contact_id", "Proveedor", { type: "select", source: "suppliers" }),
      field("paid", "Abono pagado (COP)", { type: "number", min: 0, value: 0 }),
      field("due_date", "Fecha de vencimiento", {
        type: "date",
        optional: true,
      }),
      notes,
    ],
  },
};
