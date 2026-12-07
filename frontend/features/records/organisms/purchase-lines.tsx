"use client";
import { Plus, Trash2 } from "lucide-react";
import { money, type Snapshot } from "@/shared/contracts/farm";
import { Button } from "@/frontend/components/atoms/button";
export type PurchaseLine = {
  product_id: string;
  quantity: string;
  unit_cost: string;
};
export function PurchaseLines({
  lines,
  setLines,
  data,
}: {
  lines: PurchaseLine[];
  setLines: (lines: PurchaseLine[]) => void;
  data: Snapshot;
}) {
  return (
    <div className="purchase-lines">
      <h3>Productos de la factura</h3>
      {lines.map((line, i) => (
        <div className="purchase-line" key={i}>
          <label>
            Producto
            <select
              aria-label={`Producto ${i + 1}`}
              required
              value={line.product_id}
              onChange={(e) =>
                setLines(
                  lines.map((l, j) =>
                    j === i ? { ...l, product_id: e.target.value } : l,
                  ),
                )
              }
            >
              <option value="">Seleccionar…</option>
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name as string} ({p.unit as string})
                </option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input
              aria-label={`Cantidad ${i + 1}`}
              required
              type="number"
              min="0.001"
              step="0.001"
              value={line.quantity}
              onChange={(e) =>
                setLines(
                  lines.map((l, j) =>
                    j === i ? { ...l, quantity: e.target.value } : l,
                  ),
                )
              }
            />
          </label>
          <label>
            Precio / unidad
            <input
              aria-label={`Precio ${i + 1}`}
              required
              type="number"
              min="0.01"
              step="0.01"
              value={line.unit_cost}
              onChange={(e) =>
                setLines(
                  lines.map((l, j) =>
                    j === i ? { ...l, unit_cost: e.target.value } : l,
                  ),
                )
              }
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={lines.length === 1}
            aria-label={`Quitar producto ${i + 1}`}
            onClick={() => setLines(lines.filter((_, j) => j !== i))}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ))}
      <div className="line-total">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setLines([
              ...lines,
              { product_id: "", quantity: "", unit_cost: "" },
            ])
          }
        >
          <Plus size={16} />
          Añadir producto
        </Button>
        <strong>
          Total:{" "}
          {money(
            lines.reduce(
              (s, l) => s + Number(l.quantity) * Number(l.unit_cost),
              0,
            ),
          )}
        </strong>
      </div>
    </div>
  );
}
