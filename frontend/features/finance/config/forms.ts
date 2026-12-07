import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  date,
  lot,
  field,
  notes,
} from "@/frontend/features/records/config/fields";

export const financeForms: Record<string, FormSpec> = {
  expense: {
    title: "Registrar costo / gasto",
    description:
      "Asigna costos de mano de obra, alojamiento, transporte y otros conceptos.",
    fields: [
      date,
      { ...lot, optional: true },
      field("category", "Concepto", {
        type: "select",
        options: [
          "Mano de obra",
          "Alojamiento",
          "Transporte",
          "Servicios",
          "Lechones",
          "Otros",
        ],
      }),
      field("amount", "Valor (COP)", { type: "number", min: 0.01 }),
      field("paid", "Abono pagado (COP)", { type: "number", min: 0, value: 0 }),
      notes,
    ],
  },
  payment: {
    title: "Registrar abono",
    description: "Aplica un pago o cobro a una cuenta pendiente.",
    fields: [
      field("ledger_id", "Cuenta", { type: "select", source: "pendingLedger" }),
      field("amount", "Valor del abono (COP)", { type: "number", min: 0.01 }),
      date,
      notes,
    ],
  },
};
