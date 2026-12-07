import { today, type Row } from "@/shared/contracts/farm";
export function exportCsv(rows: Row[], name: string) {
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter(
    (k) => k !== "farm_id",
  );
  const cell = (v: unknown) => {
    let s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv =
    "\uFEFF" +
    [
      keys.map(cell).join(";"),
      ...rows.map((r) => keys.map((k) => cell(r[k])).join(";")),
    ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `PorciGestion-${name}-${today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
