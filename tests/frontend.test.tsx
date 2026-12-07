import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { FarmContext, type FarmState } from "@/frontend/context/farm-context";
import { FarmTemplate } from "@/frontend/components/templates/farm-template";
import { createFarmFixture } from "./fixtures/farm";
import { getAccessState } from "@/frontend/features/auth/lib/access-state";
import { FormField } from "@/frontend/components/molecules/form-field";
import { sourceRowsWithSelection } from "@/frontend/features/records/lib/form-options";
import { forms } from "@/frontend/features/records/config/forms";
import type { Row } from "@/shared/contracts/farm";
import { farmApi } from "@/frontend/features/workspace/services/workspace-api";
import { passwordApi } from "@/frontend/features/auth/services/password-api";
import { canView, canWrite, MANAGER_ROLE } from "@/shared/security/permissions";
import { requireSignedInSession } from "@/frontend/features/auth/lib/session-result";
import type { Session } from "@supabase/supabase-js";

test("Corrections retain paid accounts and closed lots without changing workspace data", () => {
  const data = createFarmFixture();
  data.ledger = [
    { id: "paid-account", category: "Venta", amount: 100, paid: 100 },
  ];
  const accounts = sourceRowsWithSelection(
    data,
    "pendingLedger",
    "paid-account",
  );
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].id, "paid-account");
  assert.match(String(accounts[0].name), /Venta/);
  assert.equal(data.ledger[0].name, undefined);
  const count = data.lots.length;
  data.lots[0].current_count = 0;
  const lots = sourceRowsWithSelection(data, "lots", data.lots[0].id);
  assert.ok(lots.some((lot) => lot.id === data.lots[0].id));
  assert.equal(data.lots.length, count);
});

test("Changing a password requires matching confirmation and an explicit server acknowledgement", async () => {
  const saved = globalThis.fetch;
  let calls = 0;
  let confirmed = false;
  globalThis.fetch = async (url, init) => {
    calls++;
    assert.equal(url, "/api/auth/password");
    assert.equal(
      new Headers(init?.headers).get("Authorization"),
      "Bearer test-token",
    );
    return Response.json(confirmed ? { success: true } : {});
  };
  const input = {
    current_password: "old-password",
    password: "new-private-password",
    confirm_password: "new-private-password",
  };
  try {
    await assert.rejects(
      () =>
        passwordApi.change("test-token", {
          ...input,
          confirm_password: "other-password",
        }),
      /coincidir/,
    );
    assert.equal(calls, 0);
    await assert.rejects(
      () => passwordApi.change("test-token", input),
      /confirmó/,
    );
    confirmed = true;
    await passwordApi.change("test-token", input);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = saved;
  }
});
import { CreateFarmForm } from "@/frontend/features/platform/organisms/create-farm-form";
import { FarmsList } from "@/frontend/features/platform/organisms/farms-list";
import { platformApi } from "@/frontend/features/platform/services/platform-api";

function fixture(view: string): FarmState {
  const data = createFarmFixture(),
    noop = () => {};
  return {
    data,
    view,
    token: "test-token",
    email: "admin@test.invalid",
    query: "",
    setQuery: noop,
    mobile: false,
    setMobile: noop,
    form: null,
    setForm: noop,
    help: false,
    setHelp: noop,
    detail: null,
    setDetail: noop,
    toast: "",
    setToast: noop,
    error: "",
    loading: false,
    ready: true,
    dateFrom: "",
    setDateFrom: noop,
    dateTo: "",
    setDateTo: noop,
    tab: "",
    setTab: noop,
    access: "workspace",
    role: "Administrador",
    isOwner: true,
    isAdmin: true,
    permissions: [],
    canAccess: (view) =>
      canView(
        data.farm!.role,
        view,
        data.farm!.is_owner,
        data.farm!.permissions,
      ),
    canRecord: (type) =>
      canWrite(
        data.farm!.role,
        type,
        data.farm!.is_owner,
        data.farm!.permissions,
      ),
    load: async () => true,
    go: noop,
    open: noop,
    save: async () => {},
    complete: async () => {},
    filtered: (rows: Row[]) => rows,
    label: (key, id) => {
      const row = data[key].find((r) => r.id === id);
      return String(row?.code || row?.tag || row?.name || "—");
    },
    pending: data.ledger.filter((l) => Number(l.amount) > Number(l.paid)),
    exportRows: data.events,
    activeLots: data.lots.filter((l) => Number(l.current_count) > 0),
    logout: async () => {},
  };
}
test("All module screens render within the extracted template", async (t) => {
  const screens: Record<string, string> = {
    dashboard: "Cada detalle cuenta.",
    animals: "Registro individual de animales",
    lots: "Registro de precebo, levante y ceba",
    reproduction: "Control productivo y reproductivo",
    maternity: "Control gestación y maternidad",
    feeding: "Control de concentrado",
    health: "Plan vacunal y tratamientos",
    inventory: "Concentrado precebo",
    purchases: "Facturas de compra",
    sales: "Salida de animales",
    finance: "Movimientos y cuentas",
    calendar: "AGENDA DEL DÍA",
    reports: "Planilla de la granja",
    settings: "ESPACIO DE TRABAJO",
    administration: "Equipo de la granja",
  };
  for (const [view, label] of Object.entries(screens))
    await t.test(view, () => {
      const html = renderToStaticMarkup(
        <FarmContext.Provider value={fixture(view)}>
          <FarmTemplate />
        </FarmContext.Provider>,
      );
      assert.ok(html.includes(label), `${view} must keep its original content`);
      assert.ok(html.includes('class="sidebar'));
      assert.ok(html.includes('class="topbar"'));
      assert.ok(!html.includes("granja de ejemplo"));
    });
});
test("Extracted form fields keep accessible labels and inventory options", () => {
  const f = forms.feed.fields.find((f) => f.key === "product_id")!;
  const html = renderToStaticMarkup(
    <FormField
      field={f}
      data={createFarmFixture()}
      value=""
      onChange={() => {}}
    />,
  );
  assert.ok(html.includes('for="field-product_id"'));
  assert.ok(html.includes('id="field-product_id"'));
  assert.ok(html.includes("Concentrado precebo"));
  assert.ok(!html.includes("Guantes de procedimiento"));
});
test("Frontend API keeps session headers and reports backend errors", async () => {
  const previous = globalThis.fetch;
  const state = createFarmFixture();
  let called = false;
  try {
    globalThis.fetch = async (input, init) => {
      called = true;
      assert.equal(input, "/api/workspace");
      assert.equal(
        new Headers(init?.headers).get("Authorization"),
        "Bearer test-token",
      );
      return Response.json(state);
    };
    assert.equal(
      (await farmApi.getSnapshot("test-token")).farm?.name,
      state.farm?.name,
    );
    assert.ok(called);
    globalThis.fetch = async () =>
      Response.json({ error: "Tu rol no tiene permiso." }, { status: 403 });
    await assert.rejects(
      () =>
        farmApi.sendCommand("test-token", {
          type: "feed",
          requestId: crypto.randomUUID(),
          payload: {},
        }),
      /Tu rol no tiene permiso/,
    );
  } finally {
    globalThis.fetch = previous;
  }
});

test("Access requires configuration, identity and a successful real snapshot", () => {
  const base = {
    ready: true,
    configured: true,
    token: "token",
    loaded: true,
    error: "",
    hasFarm: true,
  };
  assert.equal(getAccessState({ ...base, ready: false }), "loading");
  assert.equal(getAccessState({ ...base, configured: false }), "configuration");
  assert.equal(getAccessState({ ...base, token: null }), "signin");
  assert.equal(
    getAccessState({ ...base, loaded: false, hasFarm: false }),
    "loading",
  );
  assert.equal(
    getAccessState({ ...base, loaded: false, error: "Sin conexión" }),
    "error",
  );
  assert.equal(
    getAccessState({ ...base, hasFarm: false, error: "Sin conexión" }),
    "error",
  );
  assert.equal(getAccessState({ ...base, hasFarm: false }), "onboarding");
  assert.equal(getAccessState(base), "workspace");
});

test("Unauthenticated and failed access never render farm records or production controls", () => {
  for (const access of [
    "configuration",
    "signin",
    "error",
    "loading",
  ] as const) {
    const state = {
      ...fixture("animals"),
      access,
      error: access === "error" ? "Sin conexión" : "",
    };
    const html = renderToStaticMarkup(
      <FarmContext.Provider value={state}>
        <FarmTemplate />
      </FarmContext.Provider>,
    );
    assert.ok(!html.includes("H-201"));
    assert.ok(!html.includes("Registrar animal"));
    assert.ok(!html.includes('class="sidebar'));
    if (access === "configuration")
      assert.ok(html.includes("pendiente de configuración"));
    if (access === "signin") assert.ok(html.includes("Ingresar a mi granja"));
    if (access === "error") assert.ok(html.includes("Reintentar"));
  }
});

test("New farms and read-only accounts have no implicit sample operation or write permissions", () => {
  const state = fixture("animals");
  state.role = "Consulta";
  state.isOwner = false;
  state.isAdmin = false;
  state.data.farm!.role = "Consulta";
  state.data.farm!.is_owner = false;
  let html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(!html.includes("Registrar animal"));
  state.data = {
    farm: null,
    animals: [],
    corrals: [],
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
  state.access = "onboarding";
  html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("Tu cuenta aún no tiene una granja asignada"));
  assert.ok(!html.includes("Configurar mi granja"));
  assert.ok(!html.includes("H-201"));
});

test("Writes require an explicit server acknowledgement and retain their request ID", async () => {
  const previous = globalThis.fetch;
  const command = {
    type: "feed",
    requestId: crypto.randomUUID(),
    payload: { quantity: 40 },
  };
  try {
    globalThis.fetch = async (_url, init) => {
      assert.deepEqual(JSON.parse(String(init?.body)), {
        requestId: command.requestId,
        payload: command.payload,
      });
      assert.equal(_url, "/api/feeding");
      return Response.json({});
    };
    await assert.rejects(
      () => farmApi.sendCommand("token", command),
      /no confirmó/,
    );
    globalThis.fetch = async () => Response.json({ id: "persisted-record" });
    assert.equal(
      (await farmApi.sendCommand("token", command)).id,
      "persisted-record",
    );
    globalThis.fetch = async () => Response.json({ duplicate: true });
    assert.equal((await farmApi.sendCommand("token", command)).duplicate, true);
    globalThis.fetch = async () => Response.json({ farm: null });
    await assert.rejects(
      () => farmApi.getSnapshot("token"),
      /información completa/,
    );
    globalThis.fetch = async () => new Response("Unavailable", { status: 503 });
    await assert.rejects(
      () => farmApi.getSnapshot("token"),
      /respuesta inválida/,
    );
    globalThis.fetch = async () => {
      throw new Error("Sin conexión");
    };
    await assert.rejects(
      () => farmApi.sendCommand("token", command),
      /Sin conexión/,
    );
  } finally {
    globalThis.fetch = previous;
  }
});

test("Direct registration requires a real session and surfaces rejected credentials", () => {
  const session = {
    access_token: "test-token",
    user: { id: "test-user" },
  } as Session;
  assert.equal(
    requireSignedInSession({ data: { session }, error: null }),
    session,
  );
  assert.throws(
    () => requireSignedInSession({ data: { session: null }, error: null }),
    /acceso directo/,
  );
  assert.throws(
    () =>
      requireSignedInSession({
        data: { session: null },
        error: { message: "Credenciales inválidas" },
      }),
    /Credenciales inválidas/,
  );
});

test("Workers cannot open the administration panel", () => {
  const state = fixture("administration");
  state.isOwner = false;
  state.isAdmin = false;
  state.data.farm!.is_owner = false;
  state.role = "Operario";
  state.data.farm!.role = "Operario";
  let html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("No tienes permiso para consultar este módulo"));
  assert.ok(!html.includes("Crear trabajador"));
  assert.ok(!html.includes("Trazabilidad / auditoría"));
  state.isOwner = true;
  state.isAdmin = true;
  state.data.farm!.is_owner = true;
  state.role = "Administrador";
  state.data.farm!.role = "Administrador";
  html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("Crear trabajador"));
  assert.ok(html.includes("Cuenta protegida"));
  assert.ok(html.includes("Trazabilidad / auditoría"));
});

test("Worker creation captures credentials privately and offers no administrator role", () => {
  const password = forms.create_worker.fields.find(
    (field) => field.key === "password",
  )!;
  const html = renderToStaticMarkup(
    <FormField
      field={password}
      data={createFarmFixture()}
      value=""
      onChange={() => {}}
    />,
  );
  assert.ok(html.includes('type="password"'));
  assert.match(html, /autocomplete="new-password"/i);
  assert.ok(
    !forms.member.fields
      .find((field) => field.key === "role")!
      .options!.includes("Administrador"),
  );
});

test("The public login does not offer account registration", () => {
  const state = fixture("dashboard");
  state.access = "signin";
  const html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("cuenta que te entregó el administrador"));
  assert.ok(!html.includes("Crear una cuenta"));
  assert.ok(!html.includes("Crear cuenta"));
});

test("The farm administrator has access to the same team information as the owner", () => {
  const state = fixture("administration");
  state.isOwner = false;
  state.isAdmin = true;
  state.role = MANAGER_ROLE;
  state.data.farm!.role = MANAGER_ROLE;
  state.data.farm!.is_owner = false;
  const html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("Crear trabajador"));
  assert.ok(html.includes("Equipo de la granja"));
  assert.ok(html.includes("Trazabilidad / auditoría"));
});

test("A worker with consultation access sees only the authorized modules and no write controls", () => {
  const state = fixture("animals");
  state.role = "Operario";
  state.isOwner = false;
  state.isAdmin = false;
  state.data.farm!.role = "Operario";
  state.data.farm!.is_owner = false;
  state.data.farm!.permissions = ["animals.read"];
  let html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("Registro individual de animales"));
  assert.ok(!html.includes("Registrar animal"));
  assert.ok(!html.includes("Ventas y clientes"));
  state.view = "finance";
  html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("No tienes permiso para consultar este módulo"));
  assert.ok(!html.includes("Movimientos y cuentas"));
  state.view = "dashboard";
  html = renderToStaticMarkup(
    <FarmContext.Provider value={state}>
      <FarmTemplate />
    </FarmContext.Provider>,
  );
  assert.ok(html.includes("Tu trabajo en la granja"));
  assert.ok(!html.includes("Población actual"));
});

test("Permission assignment uses native, labeled consultation and registration checkboxes", () => {
  const field = forms.create_worker.fields.find(
    (field) => field.key === "permissions",
  )!;
  const html = renderToStaticMarkup(
    <FormField
      field={field}
      data={createFarmFixture()}
      value={["animals.read"]}
      onChange={() => {}}
    />,
  );
  assert.ok(html.includes('type="checkbox"'));
  assert.ok(html.includes("Consultar"));
  assert.ok(html.includes("Registrar"));
  assert.ok(html.includes("Maternidad y nacimientos"));
  assert.equal((html.match(/checked=""/g) || []).length, 1);
});

test("Only the platform-authorized account sees the separate general administration entry", () => {
  const state = fixture("settings");
  function render() {
    return renderToStaticMarkup(
      <FarmContext.Provider value={state}>
        <FarmTemplate />
      </FarmContext.Provider>,
    );
  }
  assert.ok(!render().includes('href="/plataforma"'));
  state.data.platform_admin = true;
  const html = render();
  assert.ok(html.includes('href="/plataforma"'));
  assert.ok(html.includes("Administrar PorciGestión"));
});

test("Platform uses a separate owner form, password confirmation and explicit empty farm list", () => {
  const html = renderToStaticMarkup(
    <CreateFarmForm busy={false} onCreate={async () => {}} />,
  );
  assert.ok(html.includes("Crear granja y cuenta del dueño"));
  assert.ok(html.includes('name="owner_email"'));
  assert.equal((html.match(/type="password"/g) || []).length, 2);
  assert.match(html, /minlength="10"/i);
  const busy = renderToStaticMarkup(
    <CreateFarmForm busy={true} onCreate={async () => {}} />,
  );
  assert.equal((busy.match(/<fieldset disabled=""/g) || []).length, 2);
  assert.ok(
    renderToStaticMarkup(<FarmsList farms={[]} />).includes(
      "Todavía no hay granjas registradas",
    ),
  );
});

test("Platform client requires a confirmed creation response and forwards the stable request ID", async () => {
  const originalFetch = globalThis.fetch;
  const requestId = crypto.randomUUID();
  const payload = {
    name: "Test Farm",
    gestation_days: 114,
    owner_name: "Test Owner",
    owner_email: "owner@example.invalid",
    password: "Test-password-123!",
  };
  try {
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "/api/platform/farms");
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer test-token",
      );
      assert.equal(JSON.parse(String(init?.body)).requestId, requestId);
      return Response.json({});
    };
    await assert.rejects(
      () => platformApi.createFarm("test-token", requestId, payload),
      /no confirmó/,
    );
    globalThis.fetch = async () =>
      Response.json({ id: requestId, duplicate: true });
    assert.equal(
      (await platformApi.createFarm("test-token", requestId, payload)).id,
      requestId,
    );
    globalThis.fetch = async () =>
      Response.json({ error: "Acceso restringido" }, { status: 403 });
    await assert.rejects(
      () => platformApi.getSnapshot("test-token"),
      /Acceso restringido/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
