"use client";
import { money, type Snapshot, type Row } from "@/shared/contracts/farm";
export function sourceRows(data: Snapshot, source: string): Row[] {
  if (source === "teamUsers")
    return data.members
      .filter(
        (member) =>
          member.user_id !== data.farm?.owner_id &&
          (data.farm?.is_owner || member.role !== "Administrador de granja"),
      )
      .map((member) => ({
        ...member,
        id: String(member.user_id),
        name: String(member.email),
      }));
  if (source === "feedProducts")
    return data.products.filter(
      (p) => p.category === "Concentrado" && p.unit === "kg",
    );
  if (source === "healthProducts")
    return data.products.filter((p) =>
      ["Medicamento", "Vacuna"].includes(String(p.category)),
    );
  if (source === "lactatingLots")
    return data.lots.filter(
      (l) => l.stage === "Lactancia" && Number(l.current_count) > 0,
    );
  if (source === "clients" || source === "suppliers")
    return data.contacts.filter(
      (c) => c.kind === (source === "clients" ? "Cliente" : "Proveedor"),
    );
  if (source === "pendingLedger")
    return data.ledger
      .filter((l) => Number(l.amount) > Number(l.paid))
      .map((l) => ({
        ...l,
        name: `${l.category} · saldo ${money(Number(l.amount) - Number(l.paid))}`,
      }));
  if (source === "animals")
    return data.animals.filter(
      (a) => !["Muerte", "Descarte"].includes(String(a.status)),
    );
  if (source === "lots")
    return data.lots.filter((l) => Number(l.current_count) > 0);
  return (data[source as keyof Snapshot] || []) as Row[];
}
/** Conserva la selección original al corregir un registro ya cerrado o pagado. */
export function sourceRowsWithSelection(
  data: Snapshot,
  source: string,
  value: unknown,
): Row[] {
  const options = sourceRows(data, source);
  if (typeof value !== "string" || options.some((row) => row.id === value))
    return options;
  const aliases: Record<string, keyof Snapshot> = {
    pendingLedger: "ledger",
    lactatingLots: "lots",
    feedProducts: "products",
    healthProducts: "products",
    clients: "contacts",
    suppliers: "contacts",
  };
  const collection = data[aliases[source] || (source as keyof Snapshot)];
  const original = Array.isArray(collection)
    ? (collection as Row[]).find((row) => row.id === value)
    : undefined;
  if (!original) return options;
  return [
    ...options,
    source === "pendingLedger"
      ? {
          ...original,
          name: `${original.category} · saldo ${money(Number(original.amount) - Number(original.paid))}`,
        }
      : original,
  ];
}

export function rowLabel(r: Row) {
  return String(r.name || r.code || r.tag || r.title || r.id);
}
