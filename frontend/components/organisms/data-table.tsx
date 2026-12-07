import type { ReactNode } from "react";
import { SearchX } from "lucide-react";
import type { Row } from "@/shared/contracts/farm";
export type Column = {
  key: string;
  label: string;
  render?: (row: Row) => ReactNode;
};
export function DataTable({
  rows,
  columns,
  onRow,
  empty = "Todavía no hay registros",
  sub = "Los registros que guardes aparecerán aquí.",
}: {
  rows: Row[];
  columns: Column[];
  onRow?: (r: Row) => void;
  empty?: string;
  sub?: string;
}) {
  if (!rows.length)
    return (
      <div className="empty-state">
        <SearchX size={30} />
        <h3>{empty}</h3>
        <p>{sub}</p>
      </div>
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {columns.map((c, i) => (
                <td key={c.key}>
                  {onRow && i === 0 ? (
                    <button className="table-link" onClick={() => onRow(r)}>
                      {c.render ? c.render(r) : String(r[c.key] ?? "—")}
                    </button>
                  ) : c.render ? (
                    c.render(r)
                  ) : (
                    String(r[c.key] ?? "—")
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
