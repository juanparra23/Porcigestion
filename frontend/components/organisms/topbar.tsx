"use client";
import {
  CalendarDays,
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
} from "lucide-react";
import { overview } from "@/shared/domain/analytics";
import { useFarm } from "@/frontend/context/farm-context";
import { navigation } from "@/frontend/config/navigation";
import { roleLabel } from "@/shared/contracts/farm";
export function Topbar() {
  const { data, view, email, mobile, setMobile, role, go } = useFarm();
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button
          className="mobile-toggle"
          aria-label="Abrir menú"
          onClick={() => setMobile(!mobile)}
        >
          <Menu size={22} />
        </button>
        <span className="breadcrumb-home">Mi granja</span>
        <ChevronRight size={14} />
        <strong>
          {view === "dashboard"
            ? "Panel de control"
            : view === "administration"
              ? "Administración de usuarios"
              : navigation.flatMap((g) => g.items).find((i) => i.id === view)
                  ?.label || "Configuración"}
        </strong>
      </div>
      <div className="topbar-right">
        <div className="header-date">
          <CalendarDays size={16} />
          {new Intl.DateTimeFormat("es-CO", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "America/Bogota",
          }).format(new Date())}
        </div>
        <button
          className="notification-button"
          aria-label="Ver actividades y alertas"
          onClick={() => go("calendar")}
        >
          <Bell size={19} />
          {overview(data).tasks.length > 0 && <i />}
        </button>
        <span className="topbar-divider" />
        <button className="profile" onClick={() => go("settings")}>
          <span className="avatar">{email.slice(0, 2).toUpperCase()}</span>
          <span>
            <strong>{email.split("@")[0]}</strong>
            <small>{data.farm ? roleLabel(role) : "Sin granja asignada"}</small>
          </span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}
