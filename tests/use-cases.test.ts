import test from "node:test";
import assert from "node:assert/strict";
import { recordEvent } from "@/backend/modules/records/service/records";
import { commandHandlers } from "@/backend/infrastructure/composition/command-handlers";
import { commandSchemas } from "@/shared/contracts/commands";
import { forms } from "@/frontend/features/records/config/forms";
import { executeCommand } from "@/backend/shared/services/command.service";
import type {
  CommandExecution,
  FarmRepositories,
  UnitOfWork,
  WorkspaceSession,
} from "@/backend/shared/application/unit-of-work";
import {
  BusinessRuleError,
  AuthorizationError,
  InfrastructureError,
  ConflictError,
} from "@/shared/errors";
import {
  stockBalance,
  weightedCost,
} from "@/backend/modules/inventory/domain/rules";
import type { Product } from "@/backend/modules/inventory/repository/contracts";
import {
  assertLotExit,
  assertCapacity,
} from "@/backend/modules/lots/domain/rules";
import type { Lot } from "@/backend/modules/lots/repository/contracts";
import { errorResponse, readJson } from "@/backend/shared/presentation/http";
import { today } from "@/shared/contracts/farm";
import { bindOperation } from "@/backend/shared/services/operation-service";
import {
  recordFarrowing,
  adoptPiglets,
} from "@/backend/modules/maternity/service/maternity";

function execution(repositories: Partial<FarmRepositories>): CommandExecution {
  repositories.operations ??= {
    begin: async () => {},
    complete: async () => {},
    phase: async () => {},
    find: async () => undefined,
    changes: async () => [],
    matches: async () => false,
    hasDependents: async () => false,
    restore: async () => {
      throw new Error("Unexpected reversal");
    },
    reverseDerived: async () => {},
    markReversed: async () => {},
    markReplacement: async () => {},
  };
  return {
    actor: { id: crypto.randomUUID(), email: "actor@example.invalid" },
    farm: {
      id: crypto.randomUUID(),
      name: "Unit test farm",
      owner_id: crypto.randomUUID(),
      role: "Operario",
      gestation_days: 114,
      permissions: ["feeding.write"],
    },
    requestId: crypto.randomUUID(),
    eventId: crypto.randomUUID(),
    repositories: new Proxy({} as FarmRepositories, {
      get: (_, name) => {
        const repository = repositories[name as keyof FarmRepositories];
        assert.ok(
          repository,
          `Unexpected repository dependency: ${String(name)}`,
        );
        return repository;
      },
    }),
    accounts: { findByEmail: async () => undefined },
    credentials: { verify: async () => {}, change: async () => {} },
    createAccount: async () => {
      throw new Error("Account creation is not expected");
    },
  };
}

test("Every validated command has one typed handler and every visible form has a server contract", () => {
  assert.deepEqual(
    Object.keys(commandHandlers).sort(),
    Object.keys(commandSchemas).sort(),
  );
  for (const key of Object.keys(forms))
    assert.ok(
      Object.hasOwn(commandSchemas, key),
      `No server contract for ${key}`,
    );
});

test("Event recording explicitly projects storage fields and retains functional detail in JSON", async () => {
  let captured: object | undefined;
  const ctx = execution({
    events: {
      create: async (event) => {
        captured = event;
        return event.id!;
      },
    } as FarmRepositories["events"],
  });
  const input = {
    date: today(),
    amount: 120,
    invoice: "Unit test invoice",
    paid: 100,
    lines: [{ quantity: 2 }],
    password: "must-not-be-an-event-column",
  };
  await recordEvent(ctx, "purchase", input, {
    invoice: input.invoice,
    lines: input.lines,
  });
  assert.ok(captured);
  assert.deepEqual(
    Object.keys(captured).sort(),
    [
      "id",
      "kind",
      "date",
      "animal_id",
      "lot_id",
      "product_id",
      "quantity",
      "weight",
      "amount",
      "notes",
      "details",
      "actor_id",
      "request_id",
    ].sort(),
  );
  assert.ok(!JSON.stringify(captured).includes(input.password));
  assert.equal(
    (captured as { details: { invoice: string } }).details.invoice,
    input.invoice,
  );
});

test("Stock, weighted cost, capacity and lot exit rules run without SQL or framework dependencies", () => {
  const product = { stock: "100", unit_cost: "2.5" } as Product;
  assert.equal(weightedCost(product, 100, 3.5), 3);
  assert.equal(stockBalance(product, -100), 0);
  assert.throws(() => stockBalance(product, -101), BusinessRuleError);
  assert.throws(
    () => assertCapacity({ capacity: 20, used: 19 }, 2),
    BusinessRuleError,
  );
  assert.throws(
    () =>
      assertLotExit({ current_count: 10, current_weight: "50" } as Lot, 11, 20),
    BusinessRuleError,
  );
});

test("Farrowing reserves space for the incoming mother and moves her with the litter", async () => {
  const mother = crypto.randomUUID(),
    pen = crypto.randomUUID(),
    area = crypto.randomUUID();
  let capacity = 10;
  let moved = "";
  const ctx = execution({
    animals: {
      require: async () => ({
        id: mother,
        tag: "H-01",
        sex: "Hembra",
        category: "Hembra reproductora",
        status: "Gestante",
        corral_id: crypto.randomUUID(),
        parity: 0,
      }),
      create: async () => mother,
      setStatus: async () => {},
      move: async (_id, corral) => {
        moved = corral;
      },
    },
    corrals: {
      require: async () => ({
        id: pen,
        area_id: area,
        code: "M-01",
        stage: "Lactancia",
        active: true,
        capacity,
      }),
      requireArea: async () => ({ id: area, stage: "Lactancia", active: true }),
      openLot: async () => undefined,
      occupancy: async () => ({ capacity, used: 0 }),
    } as unknown as FarmRepositories["corrals"],
    lots: {
      create: async () => crypto.randomUUID(),
      recordMovement: async () => {},
    } as unknown as FarmRepositories["lots"],
    events: {
      create: async () => crypto.randomUUID(),
      assignLitter: async () => {},
    } as unknown as FarmRepositories["events"],
    calendar: {
      completeForAnimal: async () => {},
      create: async () => crypto.randomUUID(),
    } as unknown as FarmRepositories["calendar"],
  });
  const input = {
    date: today(),
    animal_id: mother,
    corral_id: pen,
    code: "CAM-01",
    alive: 10,
    dead: 0,
    mummies: 0,
    weight: 15,
    duration: 60,
    wean_date: "2090-01-01",
  };
  await assert.rejects(() => recordFarrowing(input, ctx), BusinessRuleError);
  assert.equal(moved, "");
  capacity = 11;
  await recordFarrowing(input, ctx);
  assert.equal(moved, pen);
});
test("Adopting the last piglets releases the mother and completes her outstanding weaning task", async () => {
  const source = crypto.randomUUID(),
    target = crypto.randomUUID(),
    mother = crypto.randomUUID();
  let state = "";
  let completed = "";
  const ctx = execution({
    lots: {
      require: async (id: string) => ({
        id,
        stage: "Lactancia",
        corral_id: id,
        mother_id: mother,
        current_count: id === source ? 3 : 8,
        current_weight: 20,
        start_date: "2020-01-01",
      }),
      adjust: async () => {},
      recordMovement: async () => {},
    } as unknown as FarmRepositories["lots"],
    corrals: {
      occupancy: async () => ({ capacity: 100, used: 8 }),
    } as unknown as FarmRepositories["corrals"],
    animals: {
      setStatus: async (_id: string, status: string) => {
        state = status;
      },
    } as unknown as FarmRepositories["animals"],
    events: {
      create: async () => crypto.randomUUID(),
      latestDate: async () => null,
    } as unknown as FarmRepositories["events"],
    calendar: {
      completeForLot: async (id: string) => {
        completed = id;
      },
    } as unknown as FarmRepositories["calendar"],
  });
  await adoptPiglets(
    {
      date: today(),
      lot_id: source,
      target_id: target,
      quantity: 3,
      weight: 3,
    },
    ctx,
  );
  assert.equal(state, "Activo");
  assert.equal(completed, source);
  ctx.repositories.events.latestDate = async () => "2020-01-03";
  await assert.rejects(
    () =>
      adoptPiglets(
        {
          date: "2020-01-02",
          lot_id: source,
          target_id: target,
          quantity: 1,
          weight: 1,
        },
        ctx,
      ),
    /orden de fecha/,
  );
});

test("A permission revoked while waiting for the farm lock blocks the use case", async () => {
  const ctx = execution({});
  let reads = 0,
    handlerCalls = 0;
  const unitOfWork: UnitOfWork = {
    run: (work) =>
      work({
        access: {
          membership: async () => ({
            ...ctx.farm,
            permissions: ++reads === 1 ? ["feeding.write"] : [],
          }),
          lock: async () => {},
        },
        accounts: ctx.accounts,
        forFarm: () => {
          throw new Error(
            "Repositories must not be requested after revocation",
          );
        },
        snapshot: async () => {
          throw new Error("Unexpected read");
        },
      }),
  };
  await assert.rejects(
    () =>
      executeCommand(
        ctx.actor,
        { type: "feed", requestId: ctx.requestId, payload: {} },
        {
          unitOfWork,
          createAccount: ctx.createAccount,
          credentials: ctx.credentials,
          newId: () => ctx.eventId,
          handlers: {
            ...commandHandlers,
            feed: async () => {
              handlerCalls++;
              return "unexpected";
            },
          },
        },
      ),
    AuthorizationError,
  );
  assert.equal(handlerCalls, 0);
});

test("A confirmed retry returns before validation and produces no second operation", async () => {
  const ctx = execution({
    audits: {
      hasRequest: async () => true,
      record: async () => {
        throw new Error("Duplicate audit");
      },
    },
  });
  const session: WorkspaceSession = {
    access: { membership: async () => ctx.farm, lock: async () => {} },
    accounts: ctx.accounts,
    forFarm: () => ctx.repositories,
    snapshot: async () => {
      throw new Error("Unexpected read");
    },
  };
  assert.deepEqual(
    await executeCommand(
      ctx.actor,
      { type: "feed", requestId: ctx.requestId, payload: {} },
      {
        unitOfWork: { run: (work) => work(session) },
        handlers: commandHandlers,
        createAccount: ctx.createAccount,
        credentials: ctx.credentials,
        newId: () => ctx.eventId,
      },
    ),
    { duplicate: true },
  );
});

test("Bound services cannot be redirected by an extra operation field", async () => {
  let action = "",
    calls = 0;
  const ctx = execution({
    audits: {
      hasRequest: async () => false,
      record: async (_actor, kind) => {
        action = kind;
      },
    },
    events: { latestDate: async () => null } as FarmRepositories["events"],
  });
  const scope: WorkspaceSession = {
    access: { membership: async () => ctx.farm, lock: async () => {} },
    accounts: ctx.accounts,
    forFarm: () => ctx.repositories,
    snapshot: async () => {
      throw new Error("Unexpected snapshot");
    },
  };
  const service = bindOperation(
    "feed",
    async (payload) => {
      calls++;
      assert.equal(payload.quantity, 1);
      return ctx.eventId;
    },
    {
      unitOfWork: { run: (work) => work(scope) },
      createAccount: ctx.createAccount,
      credentials: ctx.credentials,
      newId: () => ctx.eventId,
    },
  );
  const input = {
    requestId: ctx.requestId,
    payload: {
      date: today(),
      lot_id: crypto.randomUUID(),
      product_id: crypto.randomUUID(),
      quantity: 1,
    },
    type: "create_worker",
  };
  assert.equal((await service.execute(ctx.actor, input)).id, ctx.eventId);
  assert.equal(calls, 1);
  assert.equal(action, "feed");
});

test("HTTP maps domain and infrastructure errors without exposing unexpected internal details", async () => {
  for (const [error, status] of [
    [new BusinessRuleError("Saldo insuficiente"), 400],
    [new AuthorizationError("Sin acceso"), 403],
    [new ConflictError("Duplicado"), 409],
    [new InfrastructureError("Servicio no disponible"), 503],
  ] as const) {
    const response = errorResponse(error);
    assert.equal(response.status, status);
    assert.equal((await response.json()).error, error.message);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
  const response = errorResponse({
    code: "23505",
    message: "internal credential must stay private",
  });
  assert.equal(response.status, 409);
  assert.ok(!JSON.stringify(await response.json()).includes("credential"));
  await assert.rejects(() =>
    readJson(
      new Request("http://localhost", {
        method: "POST",
        body: '{"too":"large"}',
      }),
      2,
    ),
  );
});
