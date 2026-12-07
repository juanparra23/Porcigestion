import { useFarm } from "@/frontend/context/farm-context";
import { navigation } from "@/frontend/config/navigation";
import { Button } from "@/frontend/components/atoms/button";

export function WorkerDashboard() {
  const { canAccess, canRecord, go, role } = useFarm();
  const modules = navigation
    .flatMap((group) => group.items)
    .filter((item) => item.id !== "dashboard" && canAccess(item.id));
  return (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow">MI JORNADA</span>
          <h1>Tu trabajo en la granja.</h1>
          <p>
            Estos son los módulos que tus administradores te han autorizado a
            utilizar.
          </p>
        </div>
      </section>
      <section className="panel settings-card">
        <div>
          <h2>Mis accesos</h2>
          <p>{role === "Operario" ? "Trabajador" : role}</p>
          {modules.length === 0 && (
            <p>
              Tu cuenta no tiene módulos asignados. Solicita permisos a los
              administradores de tu granja.
            </p>
          )}
          <div className="toolbar-actions">
            {modules.map((item) => (
              <Button
                key={item.id}
                variant="outline"
                onClick={() => go(item.id)}
              >
                <item.icon size={18} />
                {item.label}
              </Button>
            ))}
          </div>
          {canRecord("birth") && (
            <Button className="mt" onClick={() => go("maternity")}>
              Registrar nacimientos
            </Button>
          )}
        </div>
      </section>
    </>
  );
}
