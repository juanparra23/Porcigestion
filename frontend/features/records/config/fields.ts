import { stages } from "@/shared/contracts/farm";
import type { Field } from "@/frontend/components/molecules/form-field.types";
export const field = (
  key: string,
  label: string,
  extra: Partial<Field> = {},
): Field => ({ key, label, ...extra });
export const date = field("date", "Fecha del registro", { type: "date" });
export const notes = field("notes", "Observaciones", {
  type: "textarea",
  optional: true,
});
export const lot = field("lot_id", "Lote", { type: "select", source: "lots" });
export const animal = field("animal_id", "Identidad / chapeta", {
  type: "select",
  source: "animals",
});
export const product = field("product_id", "Producto de bodega", {
  type: "select",
  source: "products",
});
export const corral = field("corral_id", "Módulo / corral", {
  type: "select",
  source: "corrals",
});
export const qty = field("quantity", "Cantidad de animales", {
  type: "number",
  min: 1,
  integer: true,
});
export const kg = field("weight", "Peso total (kg)", {
  type: "number",
  min: 0.001,
});
export const stage = field("stage", "Etapa productiva", {
  type: "select",
  options: stages,
});
