import { useFarm } from "@/frontend/context/farm-context";
import { Sidebar } from "@/frontend/components/organisms/sidebar";
import { Topbar } from "@/frontend/components/organisms/topbar";
import { AppFooter } from "@/frontend/components/molecules/app-footer";
import { ConnectionError } from "@/frontend/components/molecules/connection-error";
import { Toast } from "@/frontend/components/molecules/toast";
import { LoadingState } from "@/frontend/components/atoms/loading-state";
import { HelpDialog } from "@/frontend/components/organisms/help-dialog";
import { RecordForm } from "@/frontend/features/records/organisms/record-form";
import { AccessPage } from "@/frontend/features/auth/pages/access-page";
import { DetailDialog } from "@/frontend/features/records/organisms/detail-dialog";
import { FarmWorkspace } from "@/frontend/app/farm-workspace";

export function FarmTemplate() {
  const {
    access,
    mobile,
    setMobile,
    error,
    form,
    setForm,
    data,
    save,
    help,
    detail,
    setDetail,
    label,
    open,
    toast,
  } = useFarm();
  if (access === "loading") return <LoadingState />;
  if (["configuration", "signin", "error"].includes(access))
    return (
      <>
        <AccessPage />
        {toast && <Toast />}
      </>
    );
  return (
    <div className="app-shell">
      <Sidebar />
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Cerrar navegación"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="workspace">
        <Topbar />
        <main className="main-content">
          {error && <ConnectionError />}
          <FarmWorkspace />
          <AppFooter />
        </main>
      </div>
      {form && (
        <RecordForm
          key={form.type}
          type={form.type}
          data={data}
          initial={form.initial}
          close={() => setForm(null)}
          save={save}
        />
      )}
      {help && <HelpDialog />}
      {detail && (
        <DetailDialog
          detail={detail}
          data={data}
          close={() => setDetail(null)}
          label={label}
          open={(type) => {
            setDetail(null);
            open(type, {
              [detail.kind === "animal" ? "animal_id" : "lot_id"]:
                detail.row.id,
            });
          }}
        />
      )}
      {toast && <Toast />}
    </div>
  );
}
