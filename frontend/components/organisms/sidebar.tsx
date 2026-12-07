"use client";
import {
  PiggyBank,
  Settings2,
  ChevronDown,
  CircleHelp,
  Sprout,
  ShieldCheck,
} from "lucide-react";
import { overview } from "@/shared/domain/analytics";
import { today } from "@/shared/contracts/farm";
import { useFarm } from "@/frontend/context/farm-context";
import { navigation } from "@/frontend/config/navigation";
export function Sidebar() {
  const { data, view, mobile, setHelp, go, isAdmin, canAccess } = useFarm();
  return (
    <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}>
      <a
        className="brand"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          go("dashboard");
        }}
      >
        <span className="brand-mark">
          <PiggyBank size={27} strokeWidth={1.6} />
        </span>
        <span>
          Porci<span className="brand-light">Gestión</span>
          <small>CRECEMOS CONTIGO</small>
        </span>
      </a>
      <button className="farm-picker" onClick={() => setHelp(true)}>
        <span className="farm-avatar">
          <Sprout size={20} />
        </span>
        <span>
          <strong>{data.farm?.name || "Mi granja"}</strong>
          <small>Gestión de ciclo completo</small>
        </span>
        <ChevronDown size={15} />
      </button>
      <nav aria-label="Navegación principal">
        {navigation.map((g) => (
          <div className="nav-group" key={g.label}>
            <p>{g.label}</p>
            {g.items
              .filter((item) => canAccess(item.id))
              .map((item) => (
                <button
                  className={view === item.id ? "nav-item active" : "nav-item"}
                  key={item.id}
                  onClick={() => go(item.id)}
                >
                  <item.icon size={19} />
                  <span>{item.label}</span>
                  {item.id === "calendar" &&
                    overview(data).tasks.filter(
                      (t) => String(t.due_date).slice(0, 10) <= today(),
                    ).length > 0 && (
                      <small className="nav-count">
                        {
                          overview(data).tasks.filter(
                            (t) => String(t.due_date).slice(0, 10) <= today(),
                          ).length
                        }
                      </small>
                    )}
                </button>
              ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        {data.platform_admin && (
          <a className="nav-item" href="/plataforma">
            <ShieldCheck size={19} />
            Administrar PorciGestión
          </a>
        )}
        {isAdmin && (
          <button
            className={
              view === "administration" ? "nav-item active" : "nav-item"
            }
            onClick={() => go("administration")}
          >
            <ShieldCheck size={19} />
            Administración de usuarios
          </button>
        )}
        <button
          className={view === "settings" ? "nav-item active" : "nav-item"}
          onClick={() => go("settings")}
        >
          <Settings2 size={19} />
          Configuración
        </button>
        <button className="nav-item" onClick={() => setHelp(true)}>
          <CircleHelp size={19} />
          Guía de la granja
        </button>
        <div className="sidebar-note">
          <span>
            <Sprout size={17} />
            Cultivando mejores resultados
          </span>
          <small>Una buena gestión comienza con un registro.</small>
        </div>
      </div>
    </aside>
  );
}
