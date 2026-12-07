"use client";
import { ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import type { Row } from "@/shared/contracts/farm";
import { MemberStatusDialog } from "../organisms/member-status-dialog";
import { CorrectionDialog } from "@/frontend/features/records/organisms/correction-dialog";
import { reversibleActions } from "@/shared/contracts/operations";

import { forms } from "@/frontend/features/records/config/forms";
import { dateLabel, roleLabel } from "@/shared/contracts/farm";
import { DataTable } from "@/frontend/components/organisms/data-table";
import { Badge } from "@/frontend/components/atoms/badge";

import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
import { eventNames } from "@/frontend/config/content";
export function AdministrationPage() {
  const { data, isOwner, isAdmin, filtered, open, email } = useFarm();
  const [member, setMember] = useState<Row | null>(null);
  const [correction, setCorrection] = useState<string | null>(null);
  if (!isAdmin)
    return (
      <section className="panel settings-card" role="alert">
        <h2>Acceso reservado a los administradores</h2>
        <p>
          Solo los administradores de esta granja pueden administrar el equipo y
          consultar este panel.
        </p>
      </section>
    );
  return (
    <>
      {member && (
        <MemberStatusDialog member={member} close={() => setMember(null)} />
      )}
      {correction && (
        <CorrectionDialog
          operationId={correction}
          close={() => setCorrection(null)}
        />
      )}
      <section className="panel settings-card">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN DE ACCESO</span>
          <h2>{data.farm?.name}</h2>
          <p>
            El dueño y el administrador de la granja pueden crear trabajadores y
            asignar permisos de consulta y registro. Solo el dueño puede nombrar
            o reemplazar al administrador adicional.
          </p>
          <p>
            Usa Crear trabajador para registrar su nombre, correo y contraseña.
            Su cuenta quedará asignada a esta granja con permisos para registrar
            la producción.
          </p>
        </div>
        <div className="settings-actions">
          <>
            <Badge>
              <ShieldCheck size={14} />
              {isOwner ? "Dueño de la granja" : "Administrador de la granja"}
            </Badge>
          </>
        </div>
      </section>
      <section className="panel mt">
        <div className="panel-heading">
          <h2>
            <Users size={19} />
            Equipo de la granja
          </h2>
        </div>
        <DataTable
          rows={data.members}
          columns={[
            { key: "email", label: "CORREO" },
            {
              key: "active",
              label: "ESTADO",
              render: (r) => (r.active === false ? "Inactivo" : "Activo"),
            },
            {
              key: "role",
              label: "ROL",
              render: (r) => (
                <Badge tone="neutral">
                  {r.user_id === data.farm?.owner_id
                    ? "Administrador · dueño"
                    : roleLabel(String(r.role))}
                </Badge>
              ),
            },
            {
              key: "actions",
              label: "ACCESO",
              render: (r) =>
                r.user_id === data.farm?.owner_id ||
                r.email === email ||
                (!isOwner && r.role === "Administrador de granja") ? (
                  "Cuenta protegida"
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        open("member", {
                          email: r.email,
                          role: r.role,
                          permissions: r.permissions || [],
                        })
                      }
                    >
                      Editar permisos
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        open("reset_member_password", { user_id: r.user_id })
                      }
                    >
                      Restablecer contraseña
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setMember(r)}
                    >
                      {r.active === false ? "Reactivar" : "Desactivar"}
                    </Button>
                  </>
                ),
            },
            {
              key: "permissions",
              label: "PERMISOS",
              render: (r) =>
                r.user_id === data.farm?.owner_id ||
                r.role === "Administrador de granja"
                  ? "Acceso completo"
                  : `${Array.isArray(r.permissions) ? r.permissions.length : 0} permisos asignados`,
            },
          ]}
        />
      </section>
      <section className="panel mt">
        <div className="panel-heading">
          <h2>Trazabilidad / auditoría</h2>
        </div>
        <DataTable
          rows={filtered(data.audits)}
          columns={[
            {
              key: "created_at",
              label: "FECHA",
              render: (r) => dateLabel(r.created_at),
            },
            {
              key: "action",
              label: "OPERACIÓN",
              render: (r) =>
                eventNames[String(r.action)] ||
                forms[String(r.action)]?.title ||
                String(r.action),
            },
            {
              key: "actor_id",
              label: "RESPONSABLE",
              render: (r) =>
                String(
                  data.members.find((m) => m.user_id === r.actor_id)?.email ||
                    r.actor_id,
                ),
            },
            { key: "entity_id", label: "REFERENCIA" },
            {
              key: "reason",
              label: "MOTIVO",
              render: (r) =>
                String((r.details as Record<string, unknown>)?.reason || "—"),
            },
            {
              key: "correction",
              label: "CORRECCIONES",
              render: (r) =>
                ((reversibleActions as readonly string[]).includes(
                  String(r.action),
                ) ||
                  (r.action === "reverse_operation" &&
                    !!(r.details as Record<string, unknown>)?.replacement)) &&
                typeof (r.details as Record<string, unknown>)?.request_id ===
                  "string" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCorrection(
                        String(
                          (r.details as Record<string, unknown>).request_id,
                        ),
                      )
                    }
                  >
                    Anular / corregir
                  </Button>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </section>
    </>
  );
}
