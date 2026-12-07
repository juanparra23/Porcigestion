import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "@/generated/prisma/client";
import { today } from "@/shared/contracts/farm";
import { obtenerResumenAreas } from "@/backend/infrastructure/composition/lots";
import { applyMigrations } from "../scripts/lib/migrations.mjs";

test(
  "Prisma model and migrations preserve data and enforce lot/corral rules",
  { timeout: 120000 },
  async (t) => {
    const pool = new pg.Pool({
      connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
      max: 1,
      idleTimeoutMillis: 0,
      connectionTimeoutMillis: 12000,
    });
    // Only one database session; all DDL and fixtures live inside its outer transaction.
    // Reject implicit ORM transaction boundaries so Prisma cannot commit that transaction.
    let permitBoundary = false;
    pool.on("connect", (client) => {
      const original = client.query;
      client.query = function (...args: unknown[]) {
        const first = args[0];
        const sql =
          typeof first === "string"
            ? first
            : (first as { text?: string })?.text || "";
        if (
          /^\s*(BEGIN|START\s+TRANSACTION|COMMIT|END|ROLLBACK)\b/i.test(sql) &&
          !/^\s*ROLLBACK\s+TO\s+SAVEPOINT\b/i.test(sql) &&
          !permitBoundary
        )
          throw new Error(
            "ORM tests must not commit the outer rollback transaction",
          );
        return Reflect.apply(original, client, args);
      } as typeof client.query;
    });
    // pg.Pool.query destroys a checked-out connection on a statement error. Hold
    // one client explicitly so expected constraint failures preserve savepoints.
    const held = await pool.connect();
    const release = held.release.bind(held);
    pool.query = held.query.bind(held) as typeof pool.query;
    const boundary = async (sql: string) => {
      permitBoundary = true;
      try {
        await pool.query(sql);
      } finally {
        permitBoundary = false;
      }
    };
    const db = new PrismaClient({
      adapter: new PrismaPg(pool, { schema: "porcigestion" }),
    });
    const owner = randomUUID(),
      otherOwner = randomUUID(),
      farm = randomUUID(),
      otherFarm = randomUUID(),
      pen = randomUUID(),
      otherPen = randomUUID(),
      lot = randomUUID();
    const day = new Date(today() + "T00:00:00Z");
    let applied = false;
    const initialAreaTable = (
      await pool.query("select to_regclass('porcigestion.areas') as area")
    ).rows[0].area;
    let areaId = "";
    const context = {
      usuario: { id: owner, email: "orm@example.invalid" },
      granjaId: farm,
    };
    const rejected = async (run: () => Promise<unknown>, code?: string) => {
      await pool.query("SAVEPOINT expect_rejection");
      let error: unknown;
      try {
        await run();
      } catch (e) {
        error = e;
      } finally {
        await pool.query("ROLLBACK TO SAVEPOINT expect_rejection");
        await pool.query("RELEASE SAVEPOINT expect_rejection");
      }
      assert.ok(error, "The database must reject invalid data");
      if (code) assert.equal((error as { code: string }).code, code);
    };
    try {
      const raw = await readFile(
        new URL(
          "../prisma/migrations/20261202000100_lotes_corrales/migration.sql",
          import.meta.url,
        ),
        "utf8",
      );
      assert.doesNotMatch(raw, /^\s*(COMMIT|ROLLBACK)\s*;/im);
      assert.doesNotMatch(raw, /\bDROP\s+(TABLE|SCHEMA)\b/i);
      assert.doesNotMatch(raw, /\bALTER\s+TABLE\s+(?:"auth"|auth)\s*\./i);
      await boundary("BEGIN");
      for (const id of [owner, otherOwner])
        await pool.query("insert into auth.users(id) values($1)", [id]);
      for (const [id, user] of [
        [farm, owner],
        [otherFarm, otherOwner],
      ]) {
        await pool.query(
          "insert into porcigestion.farms(id,name,owner_id) values($1,'ORM test',$2)",
          [id, user],
        );
        await pool.query(
          "insert into porcigestion.members(farm_id,user_id,email,role) values($1,$2,'orm@example.invalid','Administrador')",
          [id, user],
        );
      }
      for (const [id, f] of [
        [pen, farm],
        [otherPen, otherFarm],
      ])
        if (initialAreaTable) {
          const area = (
            await pool.query(
              "insert into porcigestion.areas(farm_id,code,name,stage) values($1,'TEST-CEBA','Ceba','Ceba') returning id",
              [f],
            )
          ).rows[0].id;
          await pool.query(
            "insert into porcigestion.corrals(id,farm_id,code,stage,capacity,area_id) values($1,$2,'C-01','Ceba',100,$3)",
            [id, f, area],
          );
        } else
          await pool.query(
            "insert into porcigestion.corrals(id,farm_id,code,stage,capacity) values($1,$2,'C-01','Ceba',100)",
            [id, f],
          );
      await pool.query(
        "insert into porcigestion.lots(id,farm_id,code,stage,corral_id,initial_count,current_count,start_date,initial_weight,current_weight) values($1,$2,'L-001','Ceba',$3,40,40,$4,4000,4000)",
        [lot, farm, pen, today()],
      );
      await applyMigrations(pool);
      applied = true;
      await t.test(
        "Existing stages and records survive the migration",
        async () => {
          const existing = await db.lote.findUniqueOrThrow({
            where: { id: lot },
          });
          assert.equal(existing.etapa, "CEBA");
          assert.equal(existing.cantidadActual, 40);
          assert.equal(existing.estado, "ABIERTO");
          const c = await db.corral.findUniqueOrThrow({ where: { id: pen } });
          assert.ok(c.areaId);
          assert.equal(c.etapa, "CEBA");
          areaId = c.areaId;
          assert.equal(await db.granja.count({ where: { id: farm } }), 1);
        },
      );
      await t.test(
        "Area population is the sum of the active lots in its corrals",
        async () => {
          const c = await db.corral.create({
            data: { granjaId: farm, areaId, codigo: "C-02", capacidad: 100 },
          });
          assert.equal(c.etapa, "CEBA");
          await db.lote.create({
            data: {
              granjaId: farm,
              corralId: c.id,
              codigo: "L-002",
              fechaIngreso: day,
              cantidadInicial: 35,
              cantidadActual: 35,
              pesoInicialKg: "3500",
              pesoActualKg: "3500",
            },
          });
          const rows = await obtenerResumenAreas(context, db);
          assert.equal(rows.find((a) => a.id === areaId)?.cantidadAnimales, 75);
          await assert.rejects(
            () => obtenerResumenAreas({ ...context, granjaId: otherFarm }, db),
            /perteneces/,
          );
        },
      );
      const batch = (
        code: string,
        extra: Partial<Prisma.LoteUncheckedCreateInput> = {},
      ) => ({
        granjaId: farm,
        corralId: pen,
        codigo: code,
        etapa: "CEBA" as const,
        fechaIngreso: day,
        cantidadInicial: 10,
        cantidadActual: 10,
        pesoInicialKg: "1000",
        pesoActualKg: "1000",
        ...extra,
      });
      await t.test(
        "Only one open lot per corral; historical closed lots are unlimited",
        async () => {
          await rejected(
            () => db.lote.create({ data: batch("L-duplicate") }),
            "P2002",
          );
          for (let n = 1; n <= 2; n++)
            await db.lote.create({
              data: batch(`L-history-${n}`, {
                estado: "CERRADO",
                fechaCierre: day,
                cantidadActual: 0,
                pesoActualKg: "0",
              }),
            });
          assert.equal(
            await db.lote.count({
              where: { granjaId: farm, corralId: pen, estado: "CERRADO" },
            }),
            2,
          );
        },
      );
      await t.test(
        "Composite foreign keys reject a corral from another farm",
        async () => {
          await rejected(() =>
            db.lote.create({
              data: batch("L-cross-farm", { corralId: otherPen }),
            }),
          );
        },
      );
      await t.test(
        "A sale line identifies its lot and supports a partial sale",
        async () => {
          const customer = await db.contacto.create({
            data: { granjaId: farm, nombre: "ORM customer", tipo: "Cliente" },
          });
          const sale = await db.venta.create({
            data: {
              granjaId: farm,
              numero: "V-001",
              clienteId: customer.id,
              fecha: day,
              destino: "ORM destination",
              responsableId: owner,
              claveIdempotencia: randomUUID(),
            },
          });
          const line = await db.detalleVenta.create({
            data: {
              granjaId: farm,
              ventaId: sale.id,
              loteId: lot,
              cantidad: 15,
              pesoTotalKg: "1500",
              precioKg: "9000",
            },
          });
          await db.movimientoLote.create({
            data: {
              granjaId: farm,
              tipo: "VENTA",
              fecha: day,
              loteOrigenId: lot,
              cantidad: 15,
              pesoTotalKg: "1500",
              responsableId: owner,
              claveIdempotencia: randomUUID(),
              detalleVentaId: line.id,
            },
          });
          // The future module service must perform these statements in one transaction.
          const updated = await db.lote.update({
            where: { id: lot },
            data: {
              cantidadActual: { decrement: 15 },
              pesoActualKg: { decrement: "1500" },
            },
          });
          assert.equal(updated.cantidadActual, 25);
          assert.equal(updated.estado, "ABIERTO");
          assert.equal(
            (await obtenerResumenAreas(context, db)).find(
              (a) => a.id === areaId,
            )?.cantidadAnimales,
            60,
          );
          assert.equal(
            line.pesoTotalKg.mul(line.precioKg).toFixed(2),
            "13500000.00",
          );
          await rejected(() =>
            db.movimientoLote.create({
              data: {
                granjaId: farm,
                tipo: "VENTA",
                fecha: day,
                loteOrigenId: lot,
                cantidad: 99,
                pesoTotalKg: "1500",
                responsableId: owner,
                claveIdempotencia: randomUUID(),
                detalleVentaId: line.id,
              },
            }),
          );
        },
      );
      await t.test(
        "Invalid quantities, overcapacity and invalid complete weighings are rejected",
        async () => {
          await rejected(() =>
            db.lote.update({
              where: { id: lot },
              data: { cantidadActual: -1 },
            }),
          );
          await rejected(() =>
            db.lote.update({
              where: { id: lot },
              data: { cantidadActual: 101 },
            }),
          );
          await rejected(() =>
            db.corral.update({ where: { id: pen }, data: { capacidad: 1 } }),
          );
          await rejected(() =>
            db.pesajeLote.create({
              data: {
                granjaId: farm,
                loteId: lot,
                fecha: day,
                alcance: "COMPLETO",
                cantidadPesada: 5,
                poblacionAlPesar: 25,
                pesoTotalKg: "500",
                responsableId: owner,
                claveIdempotencia: randomUUID(),
              },
            }),
          );
          const weight = await db.pesajeLote.create({
            data: {
              granjaId: farm,
              loteId: lot,
              fecha: day,
              alcance: "MUESTRA",
              cantidadPesada: 5,
              poblacionAlPesar: 25,
              pesoTotalKg: "500.125",
              responsableId: owner,
              claveIdempotencia: randomUUID(),
            },
          });
          assert.equal(weight.pesoTotalKg.toFixed(3), "500.125");
        },
      );
      await t.test(
        "Movements are immutable and duplicate requests cannot create another operation",
        async () => {
          const key = randomUUID(),
            data = {
              granjaId: farm,
              tipo: "MORTALIDAD" as const,
              fecha: day,
              loteOrigenId: lot,
              cantidad: 1,
              pesoTotalKg: "100",
              responsableId: owner,
              claveIdempotencia: key,
            };
          const m = await db.movimientoLote.create({ data });
          await rejected(() => db.movimientoLote.create({ data }), "P2002");
          await rejected(() =>
            db.movimientoLote.update({
              where: { id: m.id },
              data: { cantidad: 2 },
            }),
          );
          await rejected(() =>
            db.movimientoLote.delete({ where: { id: m.id } }),
          );
          await db.detalleMortalidad.create({
            data: { granjaId: farm, movimientoId: m.id, causa: "ORM fixture" },
          });
          await rejected(() =>
            db.movimientoLote.create({
              data: {
                ...data,
                tipo: "REVERSO",
                loteOrigenId: null,
                loteDestinoId: lot,
                cantidad: 2,
                reversaDeId: m.id,
                claveIdempotencia: randomUUID(),
              },
            }),
          );
          await db.movimientoLote.create({
            data: {
              ...data,
              tipo: "REVERSO",
              loteOrigenId: null,
              loteDestinoId: lot,
              reversaDeId: m.id,
              claveIdempotencia: randomUUID(),
            },
          });
        },
      );
      await t.test(
        "Closing an empty lot allows a new cycle in the same corral",
        async () => {
          await rejected(() =>
            db.lote.update({
              where: { id: lot },
              data: { estado: "CERRADO", fechaCierre: day },
            }),
          );
          await db.lote.update({
            where: { id: lot },
            data: {
              estado: "CERRADO",
              fechaCierre: day,
              cantidadActual: 0,
              pesoActualKg: "0",
            },
          });
          const next = await db.lote.create({ data: batch("L-next-cycle") });
          assert.equal(next.cantidadActual, 10);
        },
      );
      await t.test(
        "RLS protects new tables and responsible users must belong to the farm",
        async () => {
          await rejected(
            async () =>
              db.venta.create({
                data: {
                  granjaId: farm,
                  numero: "V-wrong-owner",
                  clienteId: (
                    await db.contacto.findFirstOrThrow({
                      where: { granjaId: farm },
                    })
                  ).id,
                  fecha: day,
                  destino: "ORM",
                  responsableId: otherOwner,
                  claveIdempotencia: randomUUID(),
                },
              }),
            "P2003",
          );
          await pool.query("SAVEPOINT rls_scope");
          try {
            await pool.query(
              "select set_config('request.jwt.claim.sub',$1,true)",
              [otherOwner],
            );
            await pool.query("SET LOCAL ROLE authenticated");
            assert.equal(await db.area.count({ where: { granjaId: farm } }), 0);
            assert.equal(
              await db.venta.count({ where: { granjaId: farm } }),
              0,
            );
          } finally {
            await pool.query("ROLLBACK TO SAVEPOINT rls_scope");
            await pool.query("RELEASE SAVEPOINT rls_scope");
          }
        },
      );
    } finally {
      try {
        await boundary("ROLLBACK");
        await db.$disconnect();
        assert.equal(
          (
            await pool.query(
              "select count(*)::int as n from auth.users where id=any($1::uuid[])",
              [[owner, otherOwner]],
            )
          ).rows[0].n,
          0,
        );
        if (applied)
          assert.equal(
            (
              await pool.query(
                "select to_regclass('porcigestion.areas') as area",
              )
            ).rows[0].area,
            initialAreaTable,
            "Test migrations must leave the original schema unchanged",
          );
      } finally {
        release();
        await pool.end();
      }
    }
  },
);
