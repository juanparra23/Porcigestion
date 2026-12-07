import test from "node:test";
import assert from "node:assert/strict";
import { notFound } from "next/navigation";
import {
  operationController,
  resourceOperationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { createContactDto } from "@/backend/modules/commerce/dto/create-contact";
import { completeTaskDto } from "@/backend/modules/calendar/dto/complete-task";
import {
  operationRoutes,
  operationRoute,
} from "@/shared/contracts/operation-routes";
import { pageQuerySchema } from "@/shared/contracts/http";
import { readJson, errorResponse } from "@/backend/shared/presentation/http";
import {
  bindQuery,
  type QueryUnitOfWork,
} from "@/backend/shared/services/query.service";
import { AuthenticationError, AuthorizationError } from "@/shared/errors";

const actor = { id: crypto.randomUUID(), email: "controller@example.invalid" };
const request = (payload: object, extra: object = {}) =>
  new Request("http://localhost/api/commerce/contacts", {
    method: "POST",
    body: JSON.stringify({ requestId: crypto.randomUUID(), payload, ...extra }),
  });

test("Framework control signals escape the application's HTTP error translation", () => {
  let signal: unknown;
  try {
    notFound();
  } catch (error) {
    signal = error;
  }
  assert.ok(signal);
  assert.throws(
    () => errorResponse(signal),
    (error) => error === signal,
  );
});

test("A functional controller validates its DTO, rejects operation selectors and returns a request reference", async () => {
  let calls = 0;
  const controller = operationController(
    createContactDto,
    {
      execute: async (user, input) => {
        calls++;
        assert.equal(user.id, actor.id);
        assert.equal(input.payload.name, "Cliente");
        return { id: crypto.randomUUID() };
      },
    },
    async () => actor,
  );
  assert.equal(
    (
      await controller(
        request(
          { name: "Cliente", kind: "Cliente" },
          { type: "create_worker" },
        ),
      )
    ).status,
    400,
  );
  assert.equal(
    (await controller(request({ name: "", kind: "Cliente" }))).status,
    400,
  );
  assert.equal(calls, 0);
  const valid = request({ name: "Cliente", kind: "Cliente" });
  const result = await controller(valid);
  assert.equal(result.status, 201);
  assert.ok(result.headers.get("x-request-id"));
  assert.equal(calls, 1);
  const denied = operationController(
    createContactDto,
    {
      execute: async () => {
        throw new Error("Must not execute");
      },
    },
    async () => {
      throw new AuthenticationError("Inicia sesión");
    },
  );
  assert.equal(
    (
      await denied(
        new Request("http://localhost", { method: "POST", body: "not-json" }),
      )
    ).status,
    401,
  );
});

test("Resource routes bind their path ID and reject a different ID in the body", async () => {
  const id = crypto.randomUUID();
  let calls = 0;
  const controller = resourceOperationController(
    completeTaskDto,
    {
      execute: async (_user, input) => {
        calls++;
        assert.equal(input.payload.id, id);
        return { id };
      },
    },
    async () => actor,
  );
  assert.equal(
    (await controller(request({ id: crypto.randomUUID() }), id)).status,
    400,
  );
  assert.equal(calls, 0);
  assert.equal((await controller(request({}), id)).status, 200);
  assert.equal(calls, 1);
});

test("List controllers enforce bounded pagination, ordered dates and a closed query DTO", async () => {
  let calls = 0;
  const list = listController(
    async (user, query) => {
      calls++;
      assert.equal(user.id, actor.id);
      return query;
    },
    async () => actor,
  );
  for (const query of [
    "page=0",
    "pageSize=101",
    "page=1&farm_id=another-farm",
    "from=2026-12-07&to=2026-12-01",
  ])
    assert.equal(
      (await list(new Request(`http://localhost/api/animals?${query}`))).status,
      400,
    );
  assert.equal(calls, 0);
  const response = await list(
    new Request("http://localhost/api/animals?page=2&pageSize=10"),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { page: 2, pageSize: 10 });
  assert.equal(calls, 1);
});

test("List services authorize the fixed module before opening its read repository", async () => {
  let reads = 0;
  const membership = {
    id: crypto.randomUUID(),
    name: "Test",
    owner_id: crypto.randomUUID(),
    role: "Operario" as const,
    gestation_days: 114,
    permissions: ["animals.read"],
  };
  const unit: QueryUnitOfWork = {
    run: (work) =>
      work({
        access: { membership: async () => membership, lock: async () => {} },
        records: {
          page: async (userId, farmId, definition, query) => {
            reads++;
            assert.equal(userId, actor.id);
            assert.equal(farmId, membership.id);
            assert.equal(definition.collection, "animals");
            return { data: [], pagination: { ...query, total: 0, pages: 0 } };
          },
        },
      }),
  };
  await assert.rejects(
    () =>
      bindQuery({ collection: "ledger", views: ["finance"] }, unit)(
        actor,
        pageQuerySchema.parse({}),
      ),
    AuthorizationError,
  );
  assert.equal(reads, 0);
  await bindQuery({ collection: "animals", views: ["animals"] }, unit)(
    actor,
    pageQuerySchema.parse({}),
  );
  assert.equal(reads, 1);
});

test("JSON requests are limited by UTF-8 bytes even without a Content-Length header", async () => {
  const tooLarge = new Request("http://localhost", {
    method: "POST",
    body: JSON.stringify({ text: "ñ".repeat(10) }),
  });
  try {
    await readJson(tooLarge, 20);
    assert.fail("Expected byte limit");
  } catch (error) {
    assert.equal(errorResponse(error).status, 413);
  }
  const invalid = new Request("http://localhost", {
    method: "POST",
    body: new Uint8Array([0xff, 0xfe]),
  });
  await assert.rejects(() => readJson(invalid, 100), /UTF-8/);
});

test("Every concrete write route requires authentication and the client catalog resolves it", async () => {
  const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const savedKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://auth-test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_only";
  try {
    for (const [type, route] of Object.entries(operationRoutes)) {
      const routeModule = await import(
        `../app${route.path.replace(":id", "[id]")}/route.ts`
      );
      const id = crypto.randomUUID();
      const request = new Request(
        `http://localhost${route.path.replace(":id", id)}`,
        { method: route.method, body: "invalid JSON" },
      );
      const result = await routeModule[route.method](request, {
        params: Promise.resolve({ id }),
      });
      assert.equal(result.status, 401, `${route.method} ${route.path}`);
      assert.equal(
        operationRoute(type, { id }).path,
        route.path.replace(":id", id),
      );
    }
  } finally {
    if (savedUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
    if (savedKey === undefined)
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = savedKey;
  }
});
