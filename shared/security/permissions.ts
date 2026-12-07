export const MANAGER_ROLE = "Administrador de granja";
export const permissionGroups = [
  { id: "animals", label: "Animales", actions: ["animal"] },
  {
    id: "lots",
    label: "Lotes y corrales",
    actions: ["lot", "weight", "mortality", "transfer"],
    help: "Lotes, pesajes, mortalidad y traslados. La configuración de corrales corresponde a los administradores.",
  },
  {
    id: "reproduction",
    label: "Reproducción",
    actions: ["heat", "service", "diagnosis", "failure"],
  },
  {
    id: "maternity",
    label: "Maternidad y nacimientos",
    actions: ["farrowing", "birth", "temperature", "adoption", "weaning"],
  },
  { id: "feeding", label: "Alimentación", actions: ["feed"] },
  { id: "health", label: "Sanidad", actions: ["treatment", "temperature"] },
  { id: "inventory", label: "Inventario y bodega", actions: ["product"] },
  {
    id: "purchases",
    label: "Compras y proveedores",
    actions: ["purchase", "contact"],
  },
  { id: "sales", label: "Ventas y clientes", actions: ["sale", "contact"] },
  {
    id: "finance",
    label: "Finanzas",
    actions: ["expense", "payment", "contact"],
  },
  {
    id: "calendar",
    label: "Calendario y actividades",
    actions: ["task", "complete_task"],
  },
  {
    id: "reports",
    label: "Informes y planillas",
    actions: [],
    help: "Consultar informes concede también la consulta de producción, inventario y finanzas.",
  },
] as const;
export const permissionKeys: readonly string[] = permissionGroups.flatMap(
  (group) =>
    group.id === "reports"
      ? [`${group.id}.read`]
      : [`${group.id}.read`, `${group.id}.write`],
);
export const readPermissionKeys = permissionGroups.map(
  (group) => `${group.id}.read`,
);
export const workerPermissions = [
  "animals.read",
  "animals.write",
  "lots.read",
  "lots.write",
  "reproduction.read",
  "reproduction.write",
  "maternity.read",
  "maternity.write",
  "feeding.read",
  "feeding.write",
  "health.read",
  "calendar.read",
  "calendar.write",
];
export function normalizePermissions(input: readonly string[]): string[] {
  const selected = new Set(
    input.filter((permission) => permissionKeys.includes(permission)),
  );
  for (const permission of selected)
    if (permission.endsWith(".write"))
      selected.add(permission.replace(".write", ".read"));
  if (selected.has("reports.read"))
    for (const key of readPermissionKeys) selected.add(key);
  return permissionKeys.filter((key) => selected.has(key));
}
export function legacyPermissions(role: string): string[] {
  const writes =
    role === "Operario"
      ? workerPermissions.filter((key) => key.endsWith(".write"))
      : role === "Veterinario"
        ? [
            "animals.write",
            "reproduction.write",
            "maternity.write",
            "health.write",
            "calendar.write",
          ]
        : role === "Bodega"
          ? ["inventory.write", "purchases.write", "feeding.write"]
          : role === "Financiero"
            ? ["purchases.write", "sales.write", "finance.write"]
            : [];
  return normalizePermissions([...readPermissionKeys, ...writes]);
}
export const isFarmAdmin = (role: string, isOwner = false) =>
  isOwner || role === MANAGER_ROLE;
export function canView(
  role: string,
  view: string,
  isOwner = false,
  permissions?: readonly string[] | null,
): boolean {
  if (["dashboard", "settings"].includes(view)) return true;
  if (isFarmAdmin(role, isOwner)) return true;
  if (view === "administration") return false;
  const granted = permissions ?? legacyPermissions(role);
  return (
    granted.includes(`${view}.read`) ||
    (granted.includes("reports.read") &&
      readPermissionKeys.includes(`${view}.read`))
  );
}
export function canWrite(
  role: string,
  type: string,
  isOwner = false,
  permissions?: readonly string[] | null,
): boolean {
  if (type === "create_farm") return false;
  if (isFarmAdmin(role, isOwner)) return true;
  if (
    [
      "member",
      "create_worker",
      "corral",
      "area",
      "reverse_operation",
      "member_status",
      "reset_member_password",
    ].includes(type)
  )
    return false;
  const granted = permissions ?? legacyPermissions(role);
  return permissionGroups.some(
    (group) =>
      (group.actions as readonly string[]).includes(type) &&
      granted.includes(`${group.id}.write`),
  );
}
