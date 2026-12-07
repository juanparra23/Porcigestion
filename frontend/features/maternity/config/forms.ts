import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import {
  date,
  animal,
  corral,
  field,
  kg,
  notes,
  lot,
  qty,
} from "@/frontend/features/records/config/fields";

export const maternityForms: Record<string, FormSpec> = {
  farrowing: {
    title: "Control gestación y maternidad · parto",
    description:
      "Crea la camada de lactancia y actualiza el historial de la hembra.",
    fields: [
      date,
      animal,
      corral,
      field("code", "Identificación de la camada"),
      field("alive", "Nacidos vivos", {
        type: "number",
        min: 1,
        integer: true,
      }),
      field("dead", "Nacidos muertos", {
        type: "number",
        min: 0,
        integer: true,
        value: 0,
      }),
      field("mummies", "Momificados", {
        type: "number",
        min: 0,
        integer: true,
        value: 0,
      }),
      kg,
      field("duration", "Duración del parto (minutos)", {
        type: "number",
        min: 0,
      }),
      field("wean_date", "Fecha prevista de destete", { type: "date" }),
      notes,
    ],
  },
  birth: {
    title: "Control de nacimiento",
    description:
      "Detalle de cada lechón de una camada ya registrada. No incrementa nuevamente la población.",
    fields: [
      date,
      lot,
      field("piglet", "Número de lechón", {
        type: "number",
        min: 1,
        integer: true,
      }),
      field("time", "Hora de nacimiento (HH:mm)"),
      kg,
      notes,
    ],
  },
  temperature: {
    title: "Temperatura post parto",
    description:
      "Registro de temperatura de la hembra en los días posteriores al parto.",
    fields: [
      date,
      animal,
      field("shift", "Jornada", { type: "select", options: ["a.m.", "p.m."] }),
      field("temperature", "Temperatura (°C)", { type: "number", min: 25 }),
      notes,
    ],
  },
  adoption: {
    title: "Traspaso / adopción de lechones",
    description:
      "Transfiere lechones entre dos camadas sin alterar la población total.",
    fields: [
      date,
      lot,
      field("target_id", "Camada receptora", {
        type: "select",
        source: "lactatingLots",
      }),
      qty,
      kg,
      notes,
    ],
  },
  weaning: {
    title: "Registrar destete",
    description:
      "Traslada la camada completa a precebo y registra su peso al destete.",
    fields: [date, { ...lot, source: "lactatingLots" }, corral, kg, notes],
  },
};
