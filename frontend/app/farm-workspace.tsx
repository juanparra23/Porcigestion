import { useFarm } from "@/frontend/context/farm-context";
import { Onboarding } from "@/frontend/features/settings/pages/onboarding";
import { Dashboard } from "@/frontend/features/dashboard/pages/dashboard-page";
import { CalendarView } from "@/frontend/features/calendar/pages/calendar-page";
import { ModuleWelcome } from "@/frontend/components/molecules/module-welcome";
import { ModuleToolbar } from "@/frontend/components/organisms/module-toolbar";
import { DateFilters } from "@/frontend/components/molecules/date-filters";
import { ModuleContent } from "./module-content";
import { WorkerDashboard } from "@/frontend/features/dashboard/pages/worker-dashboard";

export function FarmWorkspace() {
  const {
    access,
    data,
    view,
    go,
    open,
    complete,
    setDetail,
    canAccess,
    isAdmin,
  } = useFarm();
  if (access === "onboarding") return <Onboarding />;
  if (!canAccess(view))
    return (
      <section className="panel settings-card" role="alert">
        <h2>No tienes permiso para consultar este módulo.</h2>
        <p>Solicita acceso a los administradores de tu granja.</p>
      </section>
    );
  if (view === "dashboard" && !isAdmin) return <WorkerDashboard />;
  if (view === "dashboard")
    return (
      <Dashboard
        data={data}
        go={go}
        open={open}
        complete={complete}
        detail={(row) => setDetail({ kind: "lot", row })}
      />
    );
  return (
    <>
      <ModuleWelcome />
      {view === "calendar" ? (
        <CalendarView
          data={data}
          complete={complete}
          open={(initial) => open("task", initial)}
        />
      ) : (
        <>
          <ModuleToolbar />
          {![
            "animals",
            "lots",
            "inventory",
            "settings",
            "administration",
          ].includes(view) && <DateFilters />}
          <ModuleContent />
        </>
      )}
    </>
  );
}
