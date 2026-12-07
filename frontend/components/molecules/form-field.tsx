"use client";
import { type Field } from "./form-field.types";
import { today, roleLabel, type Snapshot } from "@/shared/contracts/farm";
import {
  sourceRowsWithSelection,
  rowLabel,
} from "@/frontend/features/records/lib/form-options";
import { PermissionPicker } from "./permission-picker";
import { MANAGER_ROLE } from "@/shared/security/permissions";
export function FormField({
  field: f,
  data,
  value,
  onChange,
}: {
  field: Field;
  data: Snapshot;
  value: unknown;
  onChange: (value: string | string[]) => void;
}) {
  function control(f: Field) {
    const options = f.source
      ? sourceRowsWithSelection(data, f.source, value)
      : [];
    if (f.type === "permissions")
      return (
        <PermissionPicker
          value={Array.isArray(value) ? value.map(String) : []}
          onChange={onChange}
        />
      );
    const id = `field-${f.key}`;
    const common = {
      id,
      name: f.key,
      required: !f.optional,
      value: String(value ?? ""),
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => onChange(e.target.value),
    };
    if (f.source || f.options)
      return (
        <select {...common}>
          <option value="">
            {f.optional ? "Sin asignar" : "Seleccionar…"}
          </option>
          {f.options
            ?.filter(
              (o) =>
                f.key !== "role" || o !== MANAGER_ROLE || data.farm?.is_owner,
            )
            .map((o) => (
              <option key={o} value={o}>
                {f.key === "role" ? roleLabel(o) : o}
              </option>
            ))}
          {f.source &&
            options.map((r) => (
              <option key={r.id} value={r.id}>
                {rowLabel(r)}
              </option>
            ))}
        </select>
      );
    if (f.type === "textarea")
      return (
        <textarea
          {...common}
          rows={3}
          placeholder="Información adicional para el equipo…"
          maxLength={3000}
        />
      );
    return (
      <input
        {...common}
        type={f.type || "text"}
        min={f.min}
        max={f.key === "date" ? today() : undefined}
        step={
          f.type === "number"
            ? f.integer
              ? "1"
              : ["amount", "paid", "unit_price"].includes(f.key)
                ? "0.01"
                : "0.001"
            : undefined
        }
        autoComplete={f.type === "password" ? "new-password" : "off"}
        minLength={f.type === "password" ? 10 : undefined}
        maxLength={f.type === "password" ? 128 : 200}
      />
    );
  }
  return (
    <div
      className={
        ["textarea", "permissions"].includes(f.type || "")
          ? "form-field full"
          : "form-field"
      }
      key={f.key}
    >
      <label htmlFor={`field-${f.key}`}>
        {f.label}
        {f.optional && <small>Opcional</small>}
      </label>
      {control(f)}
      {f.help && <small>{f.help}</small>}
    </div>
  );
}
