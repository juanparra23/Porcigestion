"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRecordCommands } from "@/frontend/features/records/hooks/use-record-commands";
import { authService } from "@/frontend/features/auth/services/auth-service";
import { useAuthSession } from "@/frontend/features/auth/hooks/use-auth-session";
import { getAccessState } from "@/frontend/features/auth/lib/access-state";
import { canWrite, canView, isFarmAdmin } from "@/shared/security/permissions";
import { type Snapshot, type Row } from "@/shared/contracts/farm";
import { farmApi } from "@/frontend/features/workspace/services/workspace-api";
import { ApiError } from "@/frontend/services/http-client";
const empty: Snapshot = {
  farm: null,
  corrals: [],
  animals: [],
  lots: [],
  products: [],
  contacts: [],
  events: [],
  tasks: [],
  ledger: [],
  movements: [],
  audits: [],
  members: [],
};
export function useWorkspaceController() {
  const [data, setData] = useState<Snapshot>(empty);

  const [view, setView] = useState("dashboard");

  const [query, setQuery] = useState("");
  const [mobile, setMobile] = useState(false);
  const [form, setForm] = useState<{
    type: string;
    initial?: Record<string, unknown>;
  } | null>(null);
  const [help, setHelp] = useState(false);
  const [detail, setDetail] = useState<{ kind: string; row: Row } | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [tab, setTab] = useState("");
  const sequence = useRef(0);
  const writeKey = useRef<{ id: string; signature: string } | null>(null);

  const hasSnapshot = useRef(false);
  const invalidateLoad = useCallback(() => {
    sequence.current++;
  }, []);
  const role = data.farm?.role || "Consulta";
  const isOwner = data.farm?.is_owner === true;
  const permissions = data.farm?.permissions ?? [];
  const isAdmin = !!data.farm && isFarmAdmin(role, isOwner);
  const canAccess = (view: string) => canView(role, view, isOwner, permissions);
  const canRecord = (type: string) =>
    canWrite(role, type, isOwner, permissions);
  const clearWorkspace = useCallback(() => {
    sequence.current++;
    setData(empty);
    setLoaded(false);
    hasSnapshot.current = false;
    setLoading(false);
    setForm(null);
    setDetail(null);
    setHelp(false);
    setToast("");
    setView("dashboard");
    setQuery("");
    setTab("");
    setDateFrom("");
    setDateTo("");
    setMobile(false);
    writeKey.current = null;
  }, []);
  const { ready, token, email, identity, endSession, logout } = useAuthSession(
    clearWorkspace,
    setError,
  );
  const load = useCallback(
    async (access: string, first = false) => {
      const seq = ++sequence.current;
      setLoading(true);
      setError("");
      if (first) {
        setData(empty);
        setLoaded(false);
      }
      try {
        const result = await farmApi.getSnapshot(access);
        if (seq === sequence.current) {
          setData(result);
          setLoaded(true);
          hasSnapshot.current = true;
          setError("");
          return true;
        }
      } catch (e) {
        if (seq === sequence.current) {
          if (e instanceof ApiError && e.status === 401)
            endSession("Tu sesión expiró. Inicia sesión nuevamente.");
          else setError(e instanceof Error ? e.message : "Error de conexión.");
        }
      } finally {
        if (seq === sequence.current) setLoading(false);
      }
      return false;
    },
    [endSession],
  );
  useEffect(() => {
    if (token) {
      void load(token, !hasSnapshot.current);
      const tick = setInterval(() => {
        if (document.visibilityState === "visible") void load(token);
      }, 30000);
      return () => {
        clearInterval(tick);
        invalidateLoad();
      };
    }
  }, [token, load, invalidateLoad]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!form) writeKey.current = null;
  }, [form]);
  function go(id: string) {
    setView(id);
    setQuery("");
    setTab("");
    setMobile(false);
    setDateFrom("");
    setDateTo("");
  }
  function open(type: string, initial?: Record<string, unknown>) {
    writeKey.current = null;
    if (
      !token ||
      !loaded ||
      type === "create_farm" ||
      !data.farm ||
      !canRecord(type)
    ) {
      setToast("Tu rol tiene acceso de consulta para esta operación.");
      return;
    }
    setForm({ type, initial });
  }
  const { save, complete } = useRecordCommands({
    token,
    loaded,
    hasFarm: !!data.farm,
    canRecord,
    identity,
    writeKey,
    load,
    endSession,
    setToast,
  });
  function filtered(rows: Row[]) {
    return rows.filter(
      (r) =>
        (!query ||
          JSON.stringify(r)
            .toLocaleLowerCase("es")
            .includes(query.toLocaleLowerCase("es"))) &&
        (!dateFrom || !r.date || String(r.date).slice(0, 10) >= dateFrom) &&
        (!dateTo || !r.date || String(r.date).slice(0, 10) <= dateTo),
    );
  }
  const label = (
    key: "lots" | "animals" | "products" | "corrals" | "contacts",
    id: unknown,
  ) => {
    const r = data[key].find((r) => r.id === id);
    return String(r?.code || r?.tag || r?.name || "—");
  };
  const pending = data.ledger.filter((l) => Number(l.amount) > Number(l.paid));
  let exportRows: Row[] = data.events;
  if (view === "animals") exportRows = data.animals;
  else if (view === "lots") exportRows = data.lots;
  else if (view === "inventory")
    exportRows = tab === "Kardex" ? data.movements : data.products;
  else if (view === "finance") exportRows = data.ledger;
  else if (view === "calendar") exportRows = data.tasks;
  const exportKinds: Record<string, string[]> = {
    feeding: ["feed"],
    health: ["treatment", "temperature"],
    reproduction: ["heat", "service", "diagnosis", "failure"],
    maternity: ["farrowing", "birth", "temperature", "adoption", "weaning"],
    purchases: ["purchase"],
    sales: ["sale"],
  };
  if (exportKinds[view])
    exportRows = data.events.filter((e) =>
      exportKinds[view].includes(String(e.kind)),
    );
  const activeLots = data.lots.filter((l) => Number(l.current_count) > 0);
  return {
    data,
    view,
    token,
    email,
    query,
    setQuery,
    mobile,
    setMobile,
    form,
    setForm,
    help,
    setHelp,
    detail,
    setDetail,
    toast,
    setToast,
    error,
    loading,
    ready,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    tab,
    setTab,
    access: getAccessState({
      ready,
      configured: authService.configured,
      token,
      loaded,
      error,
      hasFarm: !!data.farm,
    }),
    role,
    isOwner,
    isAdmin,
    permissions,
    canAccess,
    canRecord,
    load,
    go,
    open,
    save,
    complete,
    filtered,
    label,
    pending,
    exportRows,
    activeLots,
    logout,
  };
}
