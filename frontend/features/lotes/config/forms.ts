import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import { areaStages } from "@/shared/contracts/farm";
import {
  corral,
  field,
  stage,
  lot,
  date,
  qty,
  kg,
  notes,
} from "@/frontend/features/records/config/fields";

export const lotesForms: Record<string, FormSpec> = {
  area: {
    title: "Nueva área",
    description: "Agrupa corrales de una misma etapa productiva.",
    fields: [
      field("code", "Código del área"),
      field("name", "Nombre del área"),
      field("stage", "Etapa productiva", {
        type: "select",
        options: areaStages,
      }),
    ],
  },
  corral: {
    title: "Nuevo corral",
    description: "Organiza las instalaciones y su capacidad.",
    fields: [
      field("code", "Nombre / número de corral"),
      field("area_id", "Área", {
        type: "select",
        source: "areas",
        optional: true,
        help: "Si se omite, se usa el área general de la etapa seleccionada.",
      }),
      { ...stage, options: areaStages },
      field("capacity", "Capacidad de animales", {
        type: "number",
        min: 1,
        integer: true,
      }),
    ],
  },
  lot: {
    title: "Registrar lote",
    description:
      "Registro de precebo, levante y ceba de cerdos. Usa el peso total del grupo.",
    fields: [
      field("code", "Identificación del lote"),
      stage,
      corral,
      date,
      qty,
      kg,
      field("age_days", "Edad inicial (días)", {
        type: "number",
        min: 0,
        integer: true,
        value: 0,
      }),
      field("amount", "Costo inicial de los animales (COP)", {
        type: "number",
        min: 0,
        value: 0,
      }),
      notes,
    ],
  },
  mortality: {
    title: "Registrar mortalidad",
    description:
      "Mortalidad de lechones lactantes, precebo, levante y ceba. Actualiza el saldo del lote.",
    fields: [
      date,
      lot,
      qty,
      field("sex", "Sexo", {
        type: "select",
        options: ["Hembra", "Macho", "Sin determinar"],
      }),
      kg,
      field("cause", "Causa de la muerte"),
      notes,
    ],
  },
  weight: {
    title: "Registrar pesaje",
    description:
      "Pesa todos los animales disponibles del lote para calcular el promedio.",
    fields: [date, lot, kg, notes],
  },
  transfer: {
    title: "Trasladar lote",
    description:
      "Traslado del lote completo a otro corral o etapa, conservando su historial.",
    fields: [date, lot, corral, stage, notes],
  },
};
