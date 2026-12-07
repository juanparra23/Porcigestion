import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
import { field } from "@/frontend/features/records/config/fields";
import { MANAGER_ROLE, workerPermissions } from "@/shared/security/permissions";
export const administrationForms: Record<string, FormSpec> = {
  reset_member_password: {
    title: "Restablecer contraseña",
    description:
      "Entrega la nueva contraseña al trabajador por un medio privado. No se envían correos.",
    fields: [
      field("user_id", "Trabajador", { type: "select", source: "teamUsers" }),
      field("password", "Nueva contraseña", { type: "password" }),
      field("confirm_password", "Repetir contraseña", { type: "password" }),
    ],
  },
  member: {
    title: "Agregar usuario existente",
    description:
      "Asigna una cuenta existente o modifica sus permisos. Solo el dueño puede nombrar al administrador de la granja.",
    fields: [
      field("email", "Correo del trabajador", { type: "email" }),
      field("role", "Rol", {
        type: "select",
        options: ["Operario", MANAGER_ROLE],
        value: "Operario",
      }),
      field("permissions", "Permisos del trabajador", {
        type: "permissions",
        value: workerPermissions,
      }),
    ],
  },
  create_worker: {
    title: "Crear trabajador",
    description:
      "Crea su cuenta y asígnala a esta granja. Entrará con el correo y la contraseña que le entregues, sin confirmar correos.",
    fields: [
      field("name", "Nombre del trabajador"),
      field("email", "Correo del trabajador", { type: "email" }),
      field("password", "Contraseña del trabajador", {
        type: "password",
        help: "Mínimo 10 caracteres. Entrégala al trabajador por un medio privado.",
      }),
      field("role", "Tipo de cuenta", {
        type: "select",
        options: ["Operario", MANAGER_ROLE],
        value: "Operario",
      }),
      field("permissions", "Permisos del trabajador", {
        type: "permissions",
        value: workerPermissions,
      }),
    ],
  },
};
