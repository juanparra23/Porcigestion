export const stages = ["Lactancia", "Precebo", "Levante", "Ceba"] as const;
export const areaStages = [
  "Reemplazo",
  "Servicio",
  "Gestación",
  "Lactancia",
  "Precebo",
  "Levante",
  "Ceba",
  "Reproductores",
] as const;
export const roles = [
  "Administrador",
  "Administrador de granja",
  "Operario",
  "Veterinario",
  "Bodega",
  "Financiero",
  "Consulta",
] as const;
export type Role = (typeof roles)[number];
export const roleLabel = (role: string) =>
  role === "Operario" ? "Trabajador" : role;
export type Row = {
  id: string;
  [key: string]:
    string | number | boolean | null | string[] | Record<string, unknown>;
};
export type Snapshot = {
  areas?: Row[];
  platform_admin?: boolean;
  farm: {
    id: string;
    name: string;
    gestation_days: number;
    role: Role;
    owner_id: string;
    is_owner: boolean;
    is_admin: boolean;
    permissions: string[];
  } | null;
  corrals: Row[];
  animals: Row[];
  lots: Row[];
  products: Row[];
  contacts: Row[];
  events: Row[];
  tasks: Row[];
  ledger: Row[];
  movements: Row[];
  audits: Row[];
  members: Row[];
};
export type Command = {
  type: string;
  requestId: string;
  payload: Record<string, unknown>;
};
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function addDays(date: string, count: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}
export const money = (value: unknown) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
export const number = (value: unknown, digits = 0) =>
  new Intl.NumberFormat("es-CO", { maximumFractionDigits: digits }).format(
    Number(value || 0),
  );
export const dateLabel = (value: unknown) =>
  value
    ? new Intl.DateTimeFormat("es-CO", {
        day: "numeric",
        month: "short",
        timeZone: "America/Bogota",
      }).format(new Date(String(value).slice(0, 10) + "T12:00:00Z"))
    : "—";
