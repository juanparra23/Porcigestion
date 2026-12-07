"use client";
import { FormField } from "@/frontend/components/molecules/form-field";
import { PurchaseLines } from "./purchase-lines";
import { useState } from "react";
import { Info, LoaderCircle } from "lucide-react";
import { forms } from "@/frontend/features/records/config/forms";
import { today, type Snapshot } from "@/shared/contracts/farm";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/frontend/components/molecules/dialog";
import { Button } from "@/frontend/components/atoms/button";
import { MANAGER_ROLE } from "@/shared/security/permissions";
export function RecordForm({
  type,
  data,
  close,
  save,
  initial = {},
}: {
  type: string;
  data: Snapshot;
  close: () => void;
  save: (type: string, payload: Record<string, unknown>) => Promise<void>;
  initial?: Record<string, unknown>;
}) {
  const spec = forms[type];
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(
      spec.fields.map((f) => [
        f.key,
        initial[f.key] ??
          f.value ??
          (f.type === "date" && f.key === "date" ? today() : ""),
      ]),
    ),
  );
  const [lines, setLines] = useState<
    Array<{ product_id: string; quantity: string; unit_cost: string }>
  >(() =>
    Array.isArray(initial.lines)
      ? initial.lines.map((line) => ({
          product_id: String(line.product_id),
          quantity: String(line.quantity),
          unit_cost: String(line.unit_cost),
        }))
      : [{ product_id: "", quantity: "", unit_cost: "" }],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent>
        <div className="modal-heading">
          <span className="eyebrow">REGISTRO DE GRANJA</span>
          <DialogTitle>{spec.title}</DialogTitle>
          <DialogDescription>{spec.description}</DialogDescription>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setBusy(true);
            try {
              await save(type, {
                ...values,
                ...(type === "purchase" ? { lines } : {}),
              });
              close();
            } catch (e) {
              setError(e instanceof Error ? e.message : "No se pudo guardar.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="form-grid">
            {spec.fields.map((f) =>
              f.type === "permissions" && values.role === MANAGER_ROLE ? (
                <p className="form-field full info-strip" key={f.key}>
                  El administrador de la granja tendrá acceso completo, junto
                  con el dueño.
                </p>
              ) : (
                <FormField
                  key={f.key}
                  field={f}
                  data={data}
                  value={values[f.key]}
                  onChange={(value) =>
                    setValues((current) => ({
                      ...current,
                      [f.key]: value,
                      ...(type === "corral" &&
                      f.key === "area_id" &&
                      data.areas?.find((area) => area.id === value)
                        ? {
                            stage: data.areas.find((area) => area.id === value)!
                              .stage,
                          }
                        : {}),
                    }))
                  }
                />
              ),
            )}
          </div>
          {type === "purchase" && (
            <PurchaseLines lines={lines} setLines={setLines} data={data} />
          )}
          {error && (
            <p role="alert" className="form-error">
              <Info size={17} />
              {error}
            </p>
          )}
          <div className="modal-footer">
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <LoaderCircle size={17} className="spin" />}
              {busy ? "Guardando…" : "Guardar registro"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
