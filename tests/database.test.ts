import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { today } from "@/shared/contracts/farm";
import { applyMigrations } from "../scripts/lib/migrations.mjs";
// A dedicated connection encloses every test record in ONE outer transaction.
// Service commits are mapped to savepoints; finally always rolls back the outer transaction.
test(
  "Supabase transactional operations, idempotency, role permissions and farm isolation",
  { timeout: 300000 },
  async (t) => {
    const c = new pg.Client({
      connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
      connectionTimeoutMillis: 12000,
    });
    await c.connect();
    await c.query("begin");
    await applyMigrations(c);
    let savepoint = 0;
    const points: string[] = [];
    const wrapped = {
      query: async (sql: string, values?: unknown[]) => {
        if (sql === "begin") {
          const p = `test_command_${++savepoint}`;
          points.push(p);
          return c.query(`savepoint ${p}`);
        }
        if (sql === "commit") {
          await c.query("reset role");
          await c.query(
            "select set_config('porcigestion.operation_id','',true),set_config('porcigestion.farm_id','',true),set_config('porcigestion.change_phase','',true)",
          );
          return c.query(`release savepoint ${points.pop()}`);
        }
        if (sql === "rollback") {
          const p = points.pop();
          await c.query(`rollback to savepoint ${p}`);
          return c.query(`release savepoint ${p}`);
        }
        return c.query(sql, values);
      },
      release: () => {},
    };
    (globalThis as unknown as { porciPool: unknown }).porciPool = {
      connect: async () => wrapped,
    };
    const { execute } =
      await import("@/backend/infrastructure/composition/workspace");
    const { snapshot: readSnapshot } =
      await import("@/backend/infrastructure/composition/workspace");
    async function snapshot(user: { id: string; email: string }) {
      const data = await readSnapshot(user);
      assert.ok(data.farm, "The test actor must have an assigned farm");
      return { ...data, farm: data.farm };
    }
    const a = {
        id: randomUUID(),
        email: `test-${randomUUID()}@example.invalid`,
      },
      b = { id: randomUUID(), email: `test-${randomUUID()}@example.invalid` },
      operator = {
        id: randomUUID(),
        email: `test-${randomUUID()}@example.invalid`,
      };
    const run = (
      type: string,
      payload: Record<string, unknown>,
      requestId = randomUUID(),
      user = a,
    ) => execute(user, { type, payload, requestId });
    const trackedUserIds = [a.id, b.id, operator.id];
    try {
      for (const user of [a, b, operator])
        await c.query("insert into auth.users(id,email) values($1,$2)", [
          user.id,
          user.email,
        ]);
      // Farm owners are provisioned before application access; worker login cannot create farms.
      for (const [user, name] of [
        [a, "Test Farm A"],
        [b, "Test Farm B"],
      ] as const) {
        const created = await c.query(
          "insert into porcigestion.farms(name,owner_id,gestation_days) values($1,$2,114) returning id",
          [name, user.id],
        );
        await c.query(
          "insert into porcigestion.members(farm_id,user_id,email,role) values($1,$2,$3,'Administrador')",
          [created.rows[0].id, user.id, user.email],
        );
      }
      const farm = (await snapshot(a)).farm.id;
      await run("member", { email: operator.email, role: "Operario" });
      await t.test(
        "Functional controllers execute their bound services and paginate farm-scoped reads",
        async () => {
          const commerce =
            await import("@/backend/modules/commerce/controller/commerce");
          const calendar =
            await import("@/backend/modules/calendar/controller/calendar");
          const farms =
            await import("@/backend/modules/farms/controller/farms");
          const originalFetch = globalThis.fetch;
          let currentActor = a;
          globalThis.fetch = async (url) => {
            assert.ok(
              String(url).endsWith("/auth/v1/user"),
              "The HTTP integration test must not call external account creation",
            );
            return Response.json({ ...currentActor, aud: "authenticated" });
          };
          const headers = {
            authorization: "Bearer fixture-token",
            "Content-Type": "application/json",
          };
          const post = (path: string, payload: object, extra: object = {}) =>
            new Request(`http://localhost${path}`, {
              method: "POST",
              headers,
              body: JSON.stringify({
                requestId: randomUUID(),
                payload,
                ...extra,
              }),
            });
          try {
            const rejected = await commerce.createContact(
              post(
                "/api/commerce/contacts",
                { name: "Blocked", kind: "Cliente" },
                { type: "create_worker" },
              ),
            );
            assert.equal(rejected.status, 400);
            const created = await commerce.createContact(
              post("/api/commerce/contacts", {
                name: "HTTP controller contact",
                kind: "Cliente",
              }),
            );
            assert.equal(created.status, 201);
            const contactId = (await created.json()).id;
            const own = await commerce.listContacts(
              new Request(
                "http://localhost/api/commerce/contacts?page=1&pageSize=100",
                { headers },
              ),
            );
            assert.equal(own.status, 200);
            const listed = await own.json();
            assert.ok(
              listed.data.some((row: { id: string }) => row.id === contactId),
            );
            assert.ok(
              listed.data.every(
                (row: { farm_id: string }) => row.farm_id === farm,
              ),
            );
            assert.equal(listed.pagination.pageSize, 100);
            assert.equal(
              (
                await commerce.listContacts(
                  new Request(
                    `http://localhost/api/commerce/contacts?farm_id=${randomUUID()}`,
                    { headers },
                  ),
                )
              ).status,
              400,
            );
            const profile = await farms.currentFarm(
              new Request("http://localhost/api/farms/current", { headers }),
            );
            assert.equal((await profile.json()).farm.id, farm);
            currentActor = b;
            const other = await commerce.listContacts(
              new Request("http://localhost/api/commerce/contacts", {
                headers,
              }),
            );
            assert.equal(other.status, 200);
            assert.ok(
              !(await other.json()).data.some(
                (row: { id: string }) => row.id === contactId,
              ),
            );
            currentActor = operator;
            assert.equal(
              (
                await commerce.listSales(
                  new Request("http://localhost/api/commerce/sales", {
                    headers,
                  }),
                )
              ).status,
              403,
            );
            currentActor = a;
            const task = await calendar.createTask(
              post("/api/calendar/tasks", {
                title: "HTTP task",
                kind: "Otra",
                due_date: today(),
              }),
            );
            assert.equal(task.status, 201);
            const taskId = (await task.json()).id;
            assert.equal(
              (
                await calendar.completeTask(
                  post(`/api/calendar/tasks/${taskId}/complete`, {
                    id: randomUUID(),
                  }),
                  taskId,
                )
              ).status,
              400,
            );
            assert.equal(
              (
                await c.query(
                  "select status from porcigestion.tasks where id=$1",
                  [taskId],
                )
              ).rows[0].status,
              "Pendiente",
            );
            assert.equal(
              (
                await calendar.completeTask(
                  post(`/api/calendar/tasks/${taskId}/complete`, {}),
                  taskId,
                )
              ).status,
              200,
            );
            assert.equal(
              (
                await c.query(
                  "select status from porcigestion.tasks where id=$1",
                  [taskId],
                )
              ).rows[0].status,
              "Completada",
            );
          } finally {
            globalThis.fetch = originalFetch;
          }
        },
      );
      await t.test(
        "Platform provisioning is separate, owner-only, recoverable and isolated",
        async () => {
          const { createPlatformFarm } =
            await import("@/backend/infrastructure/composition/platform");
          const { platformSnapshot } =
            await import("@/backend/infrastructure/composition/platform");
          const { createHash } = await import("node:crypto");
          const originalAdmins = process.env.PLATFORM_ADMIN_USER_IDS;
          process.env.PLATFORM_ADMIN_USER_IDS = a.id;
          try {
            const payload = {
              name: "Test platform provisioned farm",
              gestation_days: 114,
              owner_name: "Test Owner",
              owner_email: `test-${randomUUID()}@example.invalid`,
              password: "Test-platform-password-123!",
            };
            const command = { requestId: randomUUID(), payload };
            let calls = 0;
            const creator: import("@/backend/shared/application/accounts").AccountCreator =
              async (account) => {
                calls++;
                const id = randomUUID();
                trackedUserIds.push(id);
                await c.query(
                  "insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values($1,$2,$3,$4)",
                  [
                    id,
                    account.email,
                    { name: account.name },
                    {
                      porcigestion_provision: {
                        farm_id: account.farmId,
                        owner_id: account.ownerId,
                        request_id: account.requestId,
                        purpose: account.purpose,
                        fingerprint: account.fingerprint,
                      },
                    },
                  ],
                );
                return id;
              };
            // Owning a farm does not grant general administration, even with spoofed payload fields.
            await assert.rejects(
              () =>
                createPlatformFarm(
                  b,
                  { ...command, isPlatformAdmin: true },
                  creator,
                ),
              /exclusiva/,
            );
            await run("member", {
              email: operator.email,
              role: "Administrador de granja",
              permissions: [],
            });
            try {
              await assert.rejects(
                () => createPlatformFarm(operator, command, creator),
                /exclusiva/,
              );
              await assert.rejects(
                () => platformSnapshot(operator),
                /exclusiva/,
              );
            } finally {
              await run("member", { email: operator.email, role: "Operario" });
            }
            assert.equal(calls, 0);
            assert.equal((await snapshot(b)).platform_admin, false);
            assert.equal((await snapshot(a)).platform_admin, true);
            assert.deepEqual(await createPlatformFarm(a, command, creator), {
              id: command.requestId,
              duplicate: false,
            });
            assert.deepEqual(await createPlatformFarm(a, command, creator), {
              id: command.requestId,
              duplicate: true,
            });
            assert.equal(calls, 1);
            await assert.rejects(
              () =>
                createPlatformFarm(
                  a,
                  {
                    ...command,
                    payload: { ...payload, name: "Changed request" },
                  },
                  creator,
                ),
              /otra solicitud/,
            );
            await assert.rejects(
              () =>
                createPlatformFarm(
                  a,
                  {
                    requestId: randomUUID(),
                    payload: { ...payload, owner_email: b.email },
                  },
                  creator,
                ),
              /ya tiene una cuenta/,
            );
            assert.equal(calls, 1);
            const owner = (
              await c.query(
                "select owner_id from porcigestion.farms where id=$1",
                [command.requestId],
              )
            ).rows[0].owner_id;
            const newSnapshot = await snapshot({
              id: owner,
              email: payload.owner_email,
            });
            assert.equal(newSnapshot.farm.id, command.requestId);
            assert.equal(newSnapshot.farm.role, "Administrador");
            assert.equal(newSnapshot.farm.is_owner, true);
            assert.equal(newSnapshot.platform_admin, false);
            for (const key of [
              "animals",
              "lots",
              "corrals",
              "products",
              "events",
              "tasks",
              "ledger",
            ] as const)
              assert.deepEqual(newSnapshot[key], []);
            assert.equal(newSnapshot.members.length, 1);
            assert.equal(newSnapshot.members[0].user_id, owner);
            assert.equal(
              (await snapshot(a)).farm.id,
              farm,
              "Platform creator keeps the original farm",
            );
            const auditRows = await c.query(
              "select details from porcigestion.audits where farm_id=$1",
              [command.requestId],
            );
            assert.equal(auditRows.rows.length, 1);
            assert.ok(
              !JSON.stringify(auditRows.rows).includes(payload.password),
            );
            assert.ok(!JSON.stringify(auditRows.rows).includes('"password"'));
            assert.ok(
              (await platformSnapshot(a)).farms.some(
                (row) =>
                  row.id === command.requestId &&
                  row.owner_email === payload.owner_email &&
                  row.member_count === 1,
              ),
            );
            await c.query(
              "select set_config('request.jwt.claim.sub',$1,true)",
              [a.id],
            );
            await c.query("set local role authenticated");
            try {
              assert.equal(
                (
                  await c.query(
                    "select id from porcigestion.farms where id=$1",
                    [command.requestId],
                  )
                ).rowCount,
                0,
              );
            } finally {
              await c.query("reset role");
            }
            // Simulate Auth succeeding externally while the application transaction was interrupted.
            const interrupted = {
              requestId: randomUUID(),
              payload: {
                ...payload,
                owner_email: `test-${randomUUID()}@example.invalid`,
              },
            };
            const { password: omitted, ...details } = interrupted.payload;
            assert.ok(omitted);
            const resumedOwner = randomUUID();
            trackedUserIds.push(resumedOwner);
            await c.query(
              "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)",
              [
                resumedOwner,
                interrupted.payload.owner_email,
                {
                  porcigestion_provision: {
                    purpose: "farm_owner",
                    farm_id: interrupted.requestId,
                    owner_id: a.id,
                    request_id: interrupted.requestId,
                    fingerprint: createHash("sha256")
                      .update(JSON.stringify(details))
                      .digest("hex"),
                  },
                },
              ],
            );
            assert.equal(
              (await createPlatformFarm(a, interrupted, creator)).id,
              interrupted.requestId,
            );
            assert.equal(
              calls,
              1,
              "Recovery must not create another Auth account or overwrite credentials",
            );
            assert.equal(
              (
                await snapshot({
                  id: resumedOwner,
                  email: interrupted.payload.owner_email,
                })
              ).farm.is_owner,
              true,
            );
          } finally {
            if (originalAdmins === undefined)
              delete process.env.PLATFORM_ADMIN_USER_IDS;
            else process.env.PLATFORM_ADMIN_USER_IDS = originalAdmins;
          }
        },
      );
      await t.test(
        "Both administrators can manage workers, while the owner's account remains protected",
        async () => {
          await run("member", {
            email: operator.email,
            role: "Administrador de granja",
            permissions: [],
          });
          try {
            const ownerSnapshot = await snapshot(a);
            const memberSnapshot = await snapshot(operator);
            assert.equal(ownerSnapshot.farm.is_owner, true);
            assert.equal(memberSnapshot.farm.is_owner, false);
            assert.ok(ownerSnapshot.audits.length > 0);
            assert.equal(memberSnapshot.farm.is_admin, true);
            assert.ok(memberSnapshot.audits.length > 0);
            await assert.rejects(
              () =>
                run(
                  "member",
                  { email: a.email, role: "Operario", is_owner: true },
                  randomUUID(),
                  operator,
                ),
              /No puedes cambiar el rol del propietario/,
            );
            assert.equal((await snapshot(a)).farm.role, "Administrador");
          } finally {
            await run("member", { email: operator.email, role: "Operario" });
          }
        },
      );
      await t.test(
        "Workers cannot promote themselves or create another farm",
        async () => {
          await assert.rejects(
            () =>
              run(
                "create_farm",
                { name: "Unauthorized", gestation_days: 114 },
                randomUUID(),
                operator,
              ),
            /no pueden crear granjas/,
          );
          await assert.rejects(
            () =>
              run(
                "create_worker",
                {
                  name: "Bad",
                  email: "blocked@example.invalid",
                  password: "Blocked-password-123!",
                },
                randomUUID(),
                operator,
              ),
            /Solo los administradores/,
          );
          await assert.rejects(
            () =>
              run("member", { email: operator.email, role: "Administrador" }),
            /Rol/,
          );
          assert.equal((await snapshot(operator)).farm.role, "Operario");
        },
      );
      await t.test(
        "The owner creates an assigned worker and retrying never creates a second account or stores its password",
        async () => {
          const workerId = randomUUID();
          trackedUserIds.push(workerId);
          const command = {
            type: "create_worker",
            requestId: randomUUID(),
            payload: {
              name: "Worker test",
              email: `worker-${randomUUID()}@example.invalid`,
              password: "Private-worker-test-123!",
              role: "Operario",
            },
          };
          let calls = 0;
          const createAccount = async (
            account: import("@/backend/shared/application/accounts").AccountInput,
          ) => {
            calls++;
            assert.equal(account.farmId, farm);
            assert.equal(account.ownerId, a.id);
            await c.query(
              "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)",
              [
                workerId,
                account.email,
                {
                  porcigestion_provision: {
                    farm_id: account.farmId,
                    owner_id: account.ownerId,
                    request_id: account.requestId,
                  },
                },
              ],
            );
            return workerId;
          };
          const created = await execute(a, command, { createAccount });
          assert.ok(created.id);
          const workerSnapshot = await snapshot({
            id: workerId,
            email: command.payload.email,
          });
          assert.equal(workerSnapshot.farm.id, farm);
          assert.equal(workerSnapshot.farm.role, "Operario");
          assert.equal(workerSnapshot.farm.is_owner, false);
          const retry = await execute(a, command, { createAccount });
          assert.equal(retry.duplicate, true);
          assert.equal(calls, 1);
          const workerAudit = (await snapshot(a)).audits.filter(
            (row) =>
              row.action === "create_worker" && row.entity_id === created.id,
          );
          assert.equal(workerAudit.length, 1);
          assert.ok(
            !JSON.stringify(workerAudit).includes(command.payload.password),
          );
          assert.ok(!JSON.stringify(workerAudit).includes('"password"'));
        },
      );
      await t.test(
        "Provisioning resumes an Auth account created before a failed membership transaction",
        async () => {
          const id = randomUUID();
          trackedUserIds.push(id);
          const requestId = randomUUID();
          const email = `recovered-${randomUUID()}@example.invalid`;
          await c.query(
            "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)",
            [
              id,
              email,
              {
                porcigestion_provision: {
                  farm_id: farm,
                  owner_id: a.id,
                  request_id: requestId,
                },
              },
            ],
          );
          const result = await execute(
            a,
            {
              type: "create_worker",
              requestId,
              payload: {
                name: "Recovered worker",
                email,
                password: "Retried-password-123!",
              },
            },
            {
              createAccount: async () => {
                throw new Error("Existing account must not be created again");
              },
            },
          );
          assert.ok(result.id);
          assert.equal((await snapshot({ id, email })).farm.role, "Operario");
        },
      );
      await t.test(
        "Only one additional administrator is allowed and that administrator cannot promote or modify administrators",
        async () => {
          const candidate = {
            id: randomUUID(),
            email: `candidate-${randomUUID()}@example.invalid`,
          };
          trackedUserIds.push(candidate.id);
          await c.query("insert into auth.users(id,email) values($1,$2)", [
            candidate.id,
            candidate.email,
          ]);
          await run("member", {
            email: operator.email,
            role: "Administrador de granja",
            permissions: [],
          });
          try {
            await assert.rejects(
              () =>
                run("member", {
                  email: candidate.email,
                  role: "Administrador de granja",
                  permissions: [],
                }),
              /ya tiene un administrador/,
            );
            await assert.rejects(
              () =>
                run(
                  "member",
                  {
                    email: candidate.email,
                    role: "Administrador de granja",
                    permissions: [],
                  },
                  randomUUID(),
                  operator,
                ),
              /Solo el dueño/,
            );
            await run(
              "member",
              {
                email: candidate.email,
                role: "Operario",
                permissions: ["animals.read"],
              },
              randomUUID(),
              operator,
            );
            assert.deepEqual((await snapshot(candidate)).farm.permissions, [
              "animals.read",
            ]);
            await assert.rejects(
              () =>
                run(
                  "member",
                  { email: operator.email, role: "Operario", permissions: [] },
                  randomUUID(),
                  operator,
                ),
              /propio rol/,
            );
            await c.query("savepoint admin_cap");
            await assert.rejects(
              () =>
                c.query(
                  "insert into porcigestion.members(farm_id,user_id,email,role) values($1,$2,$3,'Administrador de granja')",
                  [farm, b.id, b.email],
                ),
              (error: unknown) => (error as { code: string }).code === "23505",
            );
            await c.query("rollback to savepoint admin_cap");
            await c.query("release savepoint admin_cap");
          } finally {
            await run("member", { email: operator.email, role: "Operario" });
          }
        },
      );
      const corral = String(
        (
          await run("corral", {
            code: "TEST-P01",
            stage: "Precebo",
            capacity: 100,
          })
        ).id,
      );
      const lot = String(
        (
          await run("lot", {
            code: "TEST-L01",
            stage: "Precebo",
            corral_id: corral,
            date: today(),
            quantity: 20,
            weight: 200,
            age_days: 30,
            amount: 100000,
          })
        ).id,
      );
      const prod = String(
        (
          await run("product", {
            name: "TEST feed",
            category: "Concentrado",
            unit: "kg",
            minimum: 20,
          })
        ).id,
      );
      const supplier = String(
        (await run("contact", { name: "TEST supplier", kind: "Proveedor" })).id,
      );
      const client = String(
        (await run("contact", { name: "TEST buyer", kind: "Cliente" })).id,
      );
      await t.test(
        "Purchase posts stock, weighted cost and payable atomically",
        async () => {
          await run("purchase", {
            date: today(),
            invoice: "TEST-001",
            contact_id: supplier,
            paid: 0,
            lines: [{ product_id: prod, quantity: 100, unit_cost: 2000 }],
          });
          const d = await snapshot(a);
          assert.equal(Number(d.products[0].stock), 100);
          assert.equal(Number(d.products[0].unit_cost), 2000);
          assert.equal(Number(d.ledger[0].amount), 200000);
        },
      );
      await t.test(
        "Feeding creates one stock movement, assigns cost and ignores identical retry",
        async () => {
          const request = randomUUID(),
            p = { date: today(), lot_id: lot, product_id: prod, quantity: 40 };
          await run("feed", p, request);
          await run("feed", p, request);
          const d = await snapshot(a);
          assert.equal(Number(d.products[0].stock), 60);
          assert.equal(Number(d.lots[0].feed_cost), 80000);
          assert.equal(d.events.filter((e) => e.kind === "feed").length, 1);
          assert.equal(d.ledger.length, 1);
        },
      );
      await t.test(
        "Insufficient stock rolls back event, movement and costs",
        async () => {
          const before = await snapshot(a);
          await assert.rejects(
            () =>
              run("feed", {
                date: today(),
                lot_id: lot,
                product_id: prod,
                quantity: 500,
              }),
            /existencias/,
          );
          const after = await snapshot(a);
          assert.equal(after.events.length, before.events.length);
          assert.equal(Number(after.products[0].stock), 60);
          assert.equal(Number(after.lots[0].feed_cost), 80000);
        },
      );
      await t.test(
        "Mortality rejects overdraw and then updates population",
        async () => {
          await assert.rejects(
            () =>
              run("mortality", {
                date: today(),
                lot_id: lot,
                quantity: 21,
                weight: 10,
                sex: "Macho",
                cause: "Test",
              }),
            /disponibles/,
          );
          await run("mortality", {
            date: today(),
            lot_id: lot,
            quantity: 1,
            weight: 10,
            sex: "Macho",
            cause: "Test",
          });
          assert.equal(Number((await snapshot(a)).lots[0].current_count), 19);
        },
      );
      await t.test(
        "Sale posts receivable, balance and revenue in one transaction",
        async () => {
          await run("sale", {
            date: today(),
            lot_id: lot,
            quantity: 2,
            weight: 20,
            unit_price: 9000,
            contact_id: client,
            destination: "Test",
            paid: 10000,
          });
          const d = await snapshot(a);
          assert.equal(Number(d.lots[0].current_count), 17);
          assert.equal(Number(d.lots[0].revenue), 180000);
          assert.equal(
            d.ledger.filter((l) => l.direction === "Ingreso").length,
            1,
          );
        },
      );
      await t.test("Duplicate invoice rolls back all its effects", async () => {
        const d = await snapshot(a);
        await assert.rejects(
          () =>
            run("purchase", {
              date: today(),
              invoice: "TEST-001",
              contact_id: supplier,
              paid: 0,
              lines: [{ product_id: prod, quantity: 50, unit_cost: 2500 }],
            }),
          /factura/,
        );
        assert.equal((await snapshot(a)).events.length, d.events.length);
      });
      await t.test(
        "Authorization denies finance to operator and isolates other farm",
        async () => {
          await assert.rejects(
            () =>
              run(
                "sale",
                {
                  date: today(),
                  lot_id: lot,
                  quantity: 1,
                  weight: 10,
                  unit_price: 9000,
                  contact_id: client,
                  destination: "Test",
                  paid: 0,
                },
                randomUUID(),
                operator,
              ),
            /permiso/,
          );
          await assert.rejects(
            () =>
              run(
                "feed",
                { date: today(), lot_id: lot, product_id: prod, quantity: 1 },
                randomUUID(),
                b,
              ),
            /pertenece/,
          );
          const d = await snapshot(b);
          assert.equal(d.lots.length, 0);
          assert.equal(d.events.length, 0);
          assert.notEqual(d.farm.id, farm);
          await c.query("savepoint rls_check");
          await c.query("select set_config('request.jwt.claim.sub',$1,true)", [
            b.id,
          ]);
          await c.query("set local role authenticated");
          assert.equal(
            (
              await c.query(
                "select * from porcigestion.lots where farm_id=$1",
                [farm],
              )
            ).rowCount,
            0,
          );
          await assert.rejects(() =>
            c.query(
              "insert into porcigestion.products(farm_id,name,category,unit) values($1,'forbidden','Concentrado','kg')",
              [farm],
            ),
          );
          await c.query("rollback to savepoint rls_check");
        },
      );
      await t.test("Capacity cannot be overdrawn", async () => {
        await assert.rejects(
          () =>
            run("lot", {
              code: "TEST-L02",
              stage: "Precebo",
              corral_id: corral,
              date: today(),
              quantity: 100,
              weight: 500,
              age_days: 30,
              amount: 0,
            }),
          /capacidad|lote abierto/,
        );
      });
      await t.test(
        "Service, diagnosis, farrowing, adoption and weaning keep the reproductive cycle connected",
        async () => {
          const maternity = String(
            (
              await run("corral", {
                code: "TEST-M01",
                stage: "Lactancia",
                capacity: 100,
              })
            ).id,
          );
          const sow = String(
            (
              await run("animal", {
                tag: "TEST-H01",
                sex: "Hembra",
                breed: "Test",
                category: "Hembra reproductora",
                corral_id: maternity,
                parity: 0,
              })
            ).id,
          );
          await run("service", {
            date: today(),
            animal_id: sow,
            male: "TEST-MACHO",
            method: "Inseminación",
            check_date: "2090-01-01",
          });
          await run("diagnosis", {
            date: today(),
            animal_id: sow,
            result: "Positivo",
          });
          await run("farrowing", {
            date: today(),
            animal_id: sow,
            corral_id: maternity,
            code: "TEST-CAM01",
            alive: 10,
            dead: 1,
            mummies: 0,
            weight: 15,
            duration: 90,
            wean_date: "2090-02-01",
          });
          let d = await snapshot(a);
          const litter = requiredRow(
            d.lots.find((l) => l.code === "TEST-CAM01"),
          );
          assert.equal(Number(litter.current_count), 10);
          assert.equal(
            requiredRow(d.animals.find((x) => x.id === sow)).status,
            "Lactante",
          );
          await assert.rejects(
            () =>
              run("farrowing", {
                date: today(),
                animal_id: sow,
                corral_id: maternity,
                code: "TEST-CAM-duplicate",
                alive: 10,
                dead: 0,
                mummies: 0,
                weight: 15,
                duration: 90,
                wean_date: "2090-02-01",
              }),
            /camada/,
          );
          const secondMaternity = String(
            (
              await run("corral", {
                code: "TEST-M02",
                stage: "Lactancia",
                capacity: 100,
              })
            ).id,
          );
          const nursery = String(
            (
              await run("corral", {
                code: "TEST-P02",
                stage: "Precebo",
                capacity: 100,
              })
            ).id,
          );
          const sow2 = String(
            (
              await run("animal", {
                tag: "TEST-H02",
                sex: "Hembra",
                breed: "Test",
                category: "Hembra reproductora",
                corral_id: secondMaternity,
                parity: 0,
              })
            ).id,
          );
          await run("farrowing", {
            date: today(),
            animal_id: sow2,
            corral_id: secondMaternity,
            code: "TEST-CAM02",
            alive: 8,
            dead: 0,
            mummies: 0,
            weight: 12,
            duration: 80,
            wean_date: "2090-02-01",
          });
          d = await snapshot(a);
          const target = requiredRow(
            d.lots.find((l) => l.code === "TEST-CAM02"),
          );
          await run("adoption", {
            date: today(),
            lot_id: litter.id,
            target_id: target.id,
            quantity: 2,
            weight: 3,
          });
          d = await snapshot(a);
          assert.equal(
            Number(
              requiredRow(d.lots.find((l) => l.id === litter.id)).current_count,
            ),
            8,
          );
          assert.equal(
            Number(
              requiredRow(d.lots.find((l) => l.id === target.id)).current_count,
            ),
            10,
          );
          await run("weaning", {
            date: today(),
            lot_id: litter.id,
            corral_id: nursery,
            weight: 12,
          });
          d = await snapshot(a);
          assert.equal(
            requiredRow(d.lots.find((l) => l.id === litter.id)).stage,
            "Precebo",
          );
          assert.equal(
            requiredRow(d.animals.find((x) => x.id === sow)).status,
            "Activo",
          );
          assert.equal(
            d.tasks.filter(
              (x) =>
                x.kind === "Destete" &&
                x.lot_id === litter.id &&
                x.status === "Pendiente",
            ).length,
            0,
          );
        },
      );
      await t.test(
        "Payments cannot exceed an outstanding receivable",
        async () => {
          const d = await snapshot(a),
            account = requiredRow(
              d.ledger.find((l) => l.direction === "Ingreso"),
            );
          await assert.rejects(
            () =>
              run("payment", {
                date: today(),
                ledger_id: account.id,
                amount: 9999999,
              }),
            /saldo/,
          );
          await run("payment", {
            date: today(),
            ledger_id: account.id,
            amount: 10000,
          });
          assert.equal(
            Number(
              requiredRow(
                (await snapshot(a)).ledger.find((l) => l.id === account.id),
              ).paid,
            ),
            20000,
          );
        },
      );
      await t.test(
        "Changing checkbox permissions immediately blocks writes and RLS hides unauthorized records",
        async () => {
          await run("member", {
            email: operator.email,
            role: "Operario",
            permissions: ["animals.read"],
          });
          let data = await snapshot(operator);
          assert.deepEqual(data.farm.permissions, ["animals.read"]);
          assert.ok(data.animals.length > 0);
          assert.deepEqual(data.lots, []);
          assert.deepEqual(data.products, []);
          assert.deepEqual(data.ledger, []);
          assert.deepEqual(data.audits, []);
          assert.equal(data.members.length, 1);
          await assert.rejects(
            () =>
              run(
                "feed",
                {
                  date: today(),
                  lot_id: lot,
                  product_id: prod,
                  quantity: 1,
                  permissions: ["feeding.write"],
                },
                randomUUID(),
                operator,
              ),
            /permiso/,
          );
          await run("member", {
            email: operator.email,
            role: "Operario",
            permissions: ["feeding.write"],
          });
          data = await snapshot(operator);
          assert.ok(data.farm.permissions.includes("feeding.read"));
          assert.ok(data.products.length > 0);
          assert.equal(
            data.products[0].unit_cost,
            undefined,
            "References must not expose inventory financial fields",
          );
          await run(
            "feed",
            { date: today(), lot_id: lot, product_id: prod, quantity: 1 },
            randomUUID(),
            operator,
          );
          await run("member", {
            email: operator.email,
            role: "Operario",
            permissions: [],
          });
          await assert.rejects(
            () =>
              run(
                "feed",
                { date: today(), lot_id: lot, product_id: prod, quantity: 1 },
                randomUUID(),
                operator,
              ),
            /permiso/,
          );
          await c.query("select set_config('request.jwt.claim.sub',$1,true)", [
            operator.id,
          ]);
          await c.query("set local role authenticated");
          try {
            assert.equal(
              (
                await c.query(
                  "select count(*)::int as n from porcigestion.events",
                )
              ).rows[0].n,
              0,
            );
            assert.equal(
              (
                await c.query(
                  "select count(*)::int as n from porcigestion.ledger",
                )
              ).rows[0].n,
              0,
            );
            assert.equal(
              (
                await c.query(
                  "select count(*)::int as n from porcigestion.members",
                )
              ).rows[0].n,
              1,
            );
          } finally {
            await c.query("reset role");
          }
        },
      );
    } finally {
      await c.query("rollback");
      try {
        assert.equal(
          (
            await c.query(
              "select count(*)::int as count from auth.users where id=any($1::uuid[])",
              [trackedUserIds],
            )
          ).rows[0].count,
          0,
          "Test users must not persist",
        );
      } finally {
        await c.end();
        delete (globalThis as unknown as { porciPool?: unknown }).porciPool;
      }
    }
  },
);

function requiredRow<T>(row: T | undefined): T {
  assert.ok(row, "Expected a persisted test row");
  return row;
}
