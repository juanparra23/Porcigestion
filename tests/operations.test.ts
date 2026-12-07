import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { today } from "@/shared/contracts/farm";
import { testTransaction } from "./helpers/transaction";
import { AuthorizationError, ConflictError } from "@/shared/errors";

test(
  "Operational corrections, active membership and the installed lot model",
  { timeout: 300000 },
  async (t) => {
    const transaction = await testTransaction(),
      c = transaction.client;
    const { execute, snapshot } =
      await import("@/backend/infrastructure/composition/workspace");
    const { reviewOperation } =
      await import("@/backend/modules/records/service/reversal");
    const { commandDependencies } =
      await import("@/backend/infrastructure/composition/dependencies");
    const owner = {
        id: randomUUID(),
        email: "operations-owner@example.invalid",
      },
      worker = { id: randomUUID(), email: "operations-worker@example.invalid" },
      outsider = {
        id: randomUUID(),
        email: "operations-other@example.invalid",
      };
    const users = [owner.id, worker.id, outsider.id];
    const run = (
      type: string,
      payload: Record<string, unknown>,
      requestId = randomUUID(),
      actor = owner,
    ) => execute(actor, { type, payload, requestId });
    const reverse = (
      operationId: string,
      replacement?: Record<string, unknown>,
      requestId = randomUUID(),
    ) =>
      run(
        "reverse_operation",
        {
          operation_id: operationId,
          reason: "Corrección verificada de la planilla",
          ...(replacement ? { replacement } : {}),
        },
        requestId,
      );
    const number = async (table: string, id: string, column: string) =>
      Number(
        (
          await c.query(
            `select ${column} as value from porcigestion.${table} where id=$1`,
            [id],
          )
        ).rows[0].value,
      );
    try {
      for (const user of [owner, worker, outsider])
        await c.query("insert into auth.users(id,email) values($1,$2)", [
          user.id,
          user.email,
        ]);
      const farm = (
        await c.query(
          "insert into porcigestion.farms(name,owner_id) values('Operational test',$1) returning id",
          [owner.id],
        )
      ).rows[0].id;
      const otherFarm = (
        await c.query(
          "insert into porcigestion.farms(name,owner_id) values('Other operational test',$1) returning id",
          [outsider.id],
        )
      ).rows[0].id;
      for (const [farmId, user] of [
        [farm, owner],
        [otherFarm, outsider],
      ] as const)
        await c.query(
          "insert into porcigestion.members(farm_id,user_id,email,role) values($1,$2,$3,'Administrador')",
          [farmId, user.id, user.email],
        );
      await run("member", { email: worker.email, role: "Operario" });
      const pen = String(
        (await run("corral", { code: "P-01", stage: "Precebo", capacity: 100 }))
          .id,
      );
      const lotInput = {
        code: "LOTE-01",
        corral_id: pen,
        stage: "Precebo",
        date: today(),
        quantity: 10,
        weight: 100,
        age_days: 30,
        amount: 0,
      };
      const openingId = randomUUID(),
        lot = String((await run("lot", lotInput, openingId)).id);
      const product = String(
        (
          await run("product", {
            name: "Feed",
            category: "Concentrado",
            unit: "kg",
            minimum: 0,
          })
        ).id,
      );
      const supplier = String(
        (await run("contact", { name: "Supplier", kind: "Proveedor" })).id,
      );
      const buyer = String(
        (await run("contact", { name: "Buyer", kind: "Cliente" })).id,
      );
      await run("purchase", {
        date: today(),
        invoice: "OP-01",
        contact_id: supplier,
        paid: 0,
        lines: [{ product_id: product, quantity: 100, unit_cost: 2 }],
      });
      await t.test(
        "Corrections restore stock and cost atomically and preserve original facts",
        async () => {
          const request = randomUUID(),
            replacementId = randomUUID();
          const input = {
            date: today(),
            lot_id: lot,
            product_id: product,
            quantity: 20,
          };
          await run("feed", input, request);
          assert.equal(await number("products", product, "stock"), 80);
          await reverse(request, { ...input, quantity: 5 }, replacementId);
          assert.equal(await number("products", product, "stock"), 95);
          assert.equal(await number("lots", lot, "feed_cost"), 10);
          const original = (
            await c.query(
              "select voided from porcigestion.events where farm_id=$1 and request_id=$2",
              [farm, request],
            )
          ).rows[0];
          assert.equal(original.voided, true);
          assert.equal(
            (
              await c.query(
                "select status from porcigestion.operations where farm_id=$1 and id=$2",
                [farm, request],
              )
            ).rows[0].status,
            "REVERSED",
          );
          assert.equal(
            (await reverse(request, { ...input, quantity: 5 }, replacementId))
              .duplicate,
            true,
          );
          // Annulling a correction must not resurrect the original erroneous entry.
          await reverse(replacementId);
          assert.equal(await number("products", product, "stock"), 100);
          assert.equal(await number("lots", lot, "feed_cost"), 0);
          assert.equal(
            (
              await c.query(
                "select voided from porcigestion.events where farm_id=$1 and request_id=$2",
                [farm, request],
              )
            ).rows[0].voided,
            true,
          );
        },
      );
      await t.test(
        "An invalid replacement rolls back the original reversal and cannot write to another farm",
        async () => {
          const request = randomUUID(),
            input = {
              date: today(),
              lot_id: lot,
              product_id: product,
              quantity: 10,
            };
          await run("feed", input, request);
          await assert.rejects(
            () => reverse(request, { ...input, quantity: 1000 }),
            /existencias/,
          );
          assert.equal(await number("products", product, "stock"), 90);
          assert.equal(
            (
              await c.query(
                "select status from porcigestion.operations where farm_id=$1 and id=$2",
                [farm, request],
              )
            ).rows[0].status,
            "APPLIED",
          );
          await assert.rejects(
            () =>
              run(
                "reverse_operation",
                { operation_id: request, reason: "Intento fuera de la granja" },
                randomUUID(),
                outsider,
              ),
            /granja/,
          );
          await assert.rejects(
            () =>
              run(
                "reverse_operation",
                { operation_id: request, reason: "Intento sin autorización" },
                randomUUID(),
                worker,
              ),
            AuthorizationError,
          );
          await reverse(request);
        },
      );
      await t.test(
        "Dependent payments block sale reversal until their effects are reversed",
        async () => {
          const saleId = randomUUID();
          await run(
            "sale",
            {
              date: today(),
              lot_id: lot,
              quantity: 2,
              weight: 20,
              unit_price: 10,
              contact_id: buyer,
              destination: "Customer",
              paid: 0,
            },
            saleId,
          );
          const ledger = (
            await c.query(
              "select l.id from porcigestion.ledger l join porcigestion.events e on e.farm_id=l.farm_id and e.id=l.event_id where e.farm_id=$1 and e.request_id=$2",
              [farm, saleId],
            )
          ).rows[0].id;
          const payment = randomUUID();
          await run(
            "payment",
            { date: today(), ledger_id: ledger, amount: 50 },
            payment,
          );
          await assert.rejects(() => reverse(saleId), ConflictError);
          await reverse(payment);
          await reverse(saleId);
          assert.equal(await number("lots", lot, "current_count"), 10);
          assert.equal(await number("lots", lot, "current_weight"), 100);
          assert.equal(
            (
              await c.query(
                "select status from porcigestion.sales where farm_id=$1 and request_id=$2",
                [farm, saleId],
              )
            ).rows[0].status,
            "ANULADA",
          );
          assert.equal(
            (
              await c.query(
                "select count(*)::int as total from porcigestion.livestock_movements where farm_id=$1 and type='REVERSO'",
                [farm],
              )
            ).rows[0].total,
            1,
          );
        },
      );
      await t.test(
        "A corral admits one open lot, closes on final exit and can start another cycle",
        async () => {
          await assert.rejects(
            () => run("lot", { ...lotInput, code: "DUPLICATE" }),
            ConflictError,
          );
          const pen2 = String(
            (
              await run("corral", {
                code: "P-02",
                stage: "Precebo",
                capacity: 100,
              })
            ).id,
          );
          const id = String(
            (
              await run("lot", {
                ...lotInput,
                code: "CYCLE-01",
                corral_id: pen2,
              })
            ).id,
          );
          await run("mortality", {
            date: today(),
            lot_id: id,
            quantity: 10,
            weight: 100,
            sex: "Sin determinar",
            cause: "Test cause",
          });
          assert.equal(
            (
              await c.query(
                "select status from porcigestion.lots where id=$1",
                [id],
              )
            ).rows[0].status,
            "CERRADO",
          );
          await run("lot", {
            ...lotInput,
            code: "CYCLE-02",
            corral_id: pen2,
            quantity: 6,
            weight: 60,
          });
          const data = await snapshot(owner);
          assert.ok(data.areas?.length);
          assert.equal(
            data.lots.filter(
              (row) => row.corral_id === pen2 && row.status === "ABIERTO",
            ).length,
            1,
          );
        },
      );
      await t.test(
        "A corrected lot opening can reuse its code while keeping the original closed record",
        async () => {
          const pen3 = String(
            (
              await run("corral", {
                code: "P-03",
                stage: "Precebo",
                capacity: 100,
              })
            ).id,
          );
          const request = randomUUID(),
            input = { ...lotInput, code: "REPLACE-OPENING", corral_id: pen3 };
          await run("lot", input, request);
          await reverse(request, { ...input, quantity: 9, weight: 90 });
          const rows = (
            await c.query(
              "select current_count,voided,status from porcigestion.lots where farm_id=$1 and code=$2 order by voided",
              [farm, input.code],
            )
          ).rows;
          assert.equal(rows.length, 2);
          assert.equal(rows[0].current_count, 9);
          assert.equal(rows[1].voided, true);
          assert.equal(rows[1].status, "CERRADO");
        },
      );
      await t.test(
        "Deactivation blocks existing sessions and RLS while preserving worker history",
        async () => {
          await run("member_status", {
            user_id: worker.id,
            active: false,
            reason: "Terminación de acceso a la granja",
          });
          assert.equal((await snapshot(worker)).farm, null);
          await assert.rejects(
            () =>
              run(
                "task",
                { title: "Forbidden", kind: "Manual", due_date: today() },
                randomUUID(),
                worker,
              ),
            AuthorizationError,
          );
          await c.query("savepoint inactive_rls");
          try {
            await c.query(
              "select set_config('request.jwt.claim.sub',$1,true)",
              [worker.id],
            );
            await c.query("set local role authenticated");
            assert.equal(
              (
                await c.query(
                  "select count(*)::int as total from porcigestion.events where farm_id=$1",
                  [farm],
                )
              ).rows[0].total,
              0,
            );
          } finally {
            await c.query("rollback to savepoint inactive_rls");
            await c.query("release savepoint inactive_rls");
          }
          await assert.rejects(() =>
            run("member_status", {
              user_id: owner.id,
              active: false,
              reason: "Intento de desactivar al dueño",
            }),
          );
          await run("member_status", {
            user_id: worker.id,
            active: true,
            reason: "Reincorporación autorizada a la granja",
          });
          assert.ok((await snapshot(worker)).farm);
          await assert.rejects(
            () =>
              reviewOperation(
                worker,
                openingId,
                commandDependencies.unitOfWork,
              ),
            AuthorizationError,
          );
        },
      );
      await t.test(
        "Password resets are farm-scoped and secrets never enter the operation journal",
        async () => {
          const changed: string[] = [];
          const credentials = {
            verify: async () => {},
            change: async (id: string) => {
              changed.push(id);
            },
          };
          const input = {
            user_id: worker.id,
            password: "new-private-password",
            confirm_password: "new-private-password",
          };
          await execute(
            owner,
            {
              type: "reset_member_password",
              payload: input,
              requestId: randomUUID(),
            },
            { credentials },
          );
          assert.deepEqual(changed, [worker.id]);
          await assert.rejects(() =>
            execute(
              owner,
              {
                type: "reset_member_password",
                payload: { ...input, user_id: outsider.id },
                requestId: randomUUID(),
              },
              { credentials },
            ),
          );
          assert.equal(changed.length, 1);
          const rows = await c.query(
            "select payload from porcigestion.operations where farm_id=$1 and action='reset_member_password'",
            [farm],
          );
          assert.ok(!JSON.stringify(rows.rows).includes(input.password));
        },
      );
    } finally {
      await transaction.rollback();
      const verify = new (await import("pg")).Client({
        connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
      });
      try {
        await verify.connect();
        assert.equal(
          (
            await verify.query(
              "select count(*)::int as total from auth.users where id=any($1::uuid[])",
              [users],
            )
          ).rows[0].total,
          0,
        );
      } finally {
        await verify.end();
      }
    }
  },
);
