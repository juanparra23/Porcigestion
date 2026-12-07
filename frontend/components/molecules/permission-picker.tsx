import {
  normalizePermissions,
  permissionGroups,
} from "@/shared/security/permissions";

export function PermissionPicker({
  value,
  onChange,
}: {
  value: readonly string[];
  onChange: (value: string[]) => void;
}) {
  function toggle(key: string, checked: boolean) {
    const next = new Set(value);
    if (checked) next.add(key);
    else {
      next.delete(key);
      if (key.endsWith(".read")) {
        next.delete(key.replace(".read", ".write"));
        next.delete("reports.read");
      }
    }
    onChange(normalizePermissions([...next]));
  }
  return (
    <div className="permission-picker">
      <p>
        Marca la información que puede consultar y los registros que puede
        realizar. Registrar incluye consultar el módulo.
      </p>
      <div className="permission-grid">
        {permissionGroups.map((group) => (
          <fieldset key={group.id}>
            <legend>{group.label}</legend>
            <label>
              <input
                type="checkbox"
                checked={value.includes(`${group.id}.read`)}
                onChange={(event) =>
                  toggle(`${group.id}.read`, event.target.checked)
                }
              />
              Consultar
            </label>
            {group.id !== "reports" && (
              <label>
                <input
                  type="checkbox"
                  checked={value.includes(`${group.id}.write`)}
                  onChange={(event) =>
                    toggle(`${group.id}.write`, event.target.checked)
                  }
                />
                Registrar
              </label>
            )}
            {"help" in group && <small>{group.help}</small>}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
