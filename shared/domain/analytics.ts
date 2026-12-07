import { today, type Row, type Snapshot } from "@/shared/contracts/farm";
export const sum = (rows: Row[], key: string) =>
  rows.reduce((s, r) => s + Number(r[key] || 0), 0);
export function lotStats(lot: Row, events: Row[]) {
  const rows = events.filter((e) => e.lot_id === lot.id);
  const feed = sum(
    rows.filter((e) => e.kind === "feed"),
    "quantity",
  );
  const mortality = sum(
    rows.filter((e) => e.kind === "mortality"),
    "quantity",
  );
  const removedWeight = sum(
    rows.filter((e) =>
      ["sale", "mortality", "adoption"].includes(String(e.kind)),
    ),
    "weight",
  );
  const adopted = events.filter(
    (e) =>
      e.kind === "adoption" &&
      (e.details as Record<string, unknown>)?.target_id === lot.id,
  );
  const gain =
    Number(lot.current_weight) +
    removedWeight -
    sum(adopted, "weight") -
    Number(lot.initial_weight);
  const latest = rows.reduce(
    (d, e) =>
      String(e.date).slice(0, 10) > d ? String(e.date).slice(0, 10) : d,
    String(lot.start_date).slice(0, 10),
  );
  const end = Number(lot.current_count) === 0 ? latest : today();
  const days = Math.max(
    1,
    Math.floor(
      (Date.parse(end) - Date.parse(String(lot.start_date).slice(0, 10))) /
        86400000,
    ),
  );
  return {
    feed,
    mortality,
    gain,
    days,
    conversion: gain > 0 && feed > 0 ? feed / gain : null,
    average:
      Number(lot.current_count) > 0
        ? Number(lot.current_weight) / Number(lot.current_count)
        : 0,
    mortalityRate:
      (mortality / (Number(lot.initial_count) + sum(adopted, "quantity"))) *
      100,
    cost: Number(lot.feed_cost) + Number(lot.other_cost),
  };
}
export function overview(data: Snapshot) {
  const active = data.animals.filter(
    (a) => !["Muerte", "Descarte"].includes(String(a.status)),
  );
  const lots = data.lots.filter((l) => Number(l.current_count) > 0);
  const stats = lots.map((l) => lotStats(l, data.events));
  const feed = stats.reduce((s, l) => s + l.feed, 0),
    gain = stats.reduce((s, l) => s + l.gain, 0);
  const mortality = sum(
    data.events.filter((e) => e.kind === "mortality"),
    "quantity",
  );
  return {
    population: sum(lots, "current_count") + active.length,
    activeLots: lots.length,
    females: active.filter((a) => a.sex === "Hembra").length,
    mortality,
    conversion: gain > 0 && feed > 0 ? feed / gain : null,
    income: sum(
      data.ledger.filter((l) => l.direction === "Ingreso"),
      "amount",
    ),
    expenses: sum(
      data.ledger.filter((l) => l.direction === "Egreso"),
      "amount",
    ),
    lowStock: data.products.filter((p) => Number(p.stock) <= Number(p.minimum)),
    tasks: data.tasks
      .filter((t) => t.status === "Pendiente")
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date))),
  };
}
