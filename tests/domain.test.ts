import test from "node:test";
import assert from "node:assert/strict";
import { parsePayload } from "@/shared/validation/commands";
import {
  canWrite,
  canView,
  normalizePermissions,
  MANAGER_ROLE,
} from "@/shared/security/permissions";
import { createFarmFixture } from "./fixtures/farm";
import { lotStats } from "@/shared/domain/analytics";
import { today, addDays } from "@/shared/contracts/farm";
test("Efficiency has no conversion without recorded consumption and positive gain", () => {
  const lot = {
    id: "lot",
    start_date: today(),
    initial_count: 10,
    current_count: 10,
    initial_weight: 100,
    current_weight: 100,
    feed_cost: 0,
    other_cost: 0,
  };
  assert.equal(lotStats(lot, []).conversion, null);
  assert.equal(lotStats({ ...lot, current_weight: 200 }, []).conversion, null);
  const stats = lotStats({ ...lot, current_weight: 200 }, [
    { id: "feed", lot_id: "lot", kind: "feed", quantity: 250, date: today() },
  ]);
  assert.equal(stats.conversion, 2.5);
});
test("Rejects negative, fractional population and impossible calendar dates", () => {
  const d = createFarmFixture();
  for (const quantity of [-1, 0, 1.5])
    assert.throws(() =>
      parsePayload("mortality", {
        date: today(),
        lot_id: d.lots[0].id,
        quantity,
        weight: 3,
        sex: "Macho",
        cause: "Registro",
      }),
    );
  assert.throws(() =>
    parsePayload("feed", {
      date: "2026-02-31",
      lot_id: d.lots[0].id,
      product_id: d.products[0].id,
      quantity: 10,
    }),
  );
  assert.throws(() =>
    parsePayload("feed", {
      date: addDays(today(), 1),
      lot_id: d.lots[0].id,
      product_id: d.products[0].id,
      quantity: 10,
    }),
  );
});
test("Role permissions protect finance, stock, health and team management", () => {
  assert.equal(canWrite("Consulta", "feed"), false);
  assert.equal(canWrite("Operario", "sale"), false);
  assert.equal(canWrite("Bodega", "member"), false);
  assert.equal(canWrite("Veterinario", "treatment"), true);
  assert.equal(canWrite("Financiero", "payment"), true);
  assert.equal(canWrite("Administrador", "member"), false);
  assert.equal(canWrite("Administrador", "member", false), false);
  assert.equal(canWrite("Administrador", "member", true), true);
  assert.equal(canWrite("Operario", "create_worker"), false);
  assert.equal(canWrite("Administrador", "create_worker", false), false);
  assert.equal(canWrite("Administrador", "create_worker", true), true);
  assert.equal(canWrite("Operario", "birth"), true);
  assert.equal(canWrite("Operario", "lot"), true);
  assert.equal(canWrite("Administrador", "sale", false), false);
});
test("Lot gain includes the recorded weight of animals sold", () => {
  const lot = {
    id: "lot",
    start_date: today(),
    initial_count: 20,
    current_count: 10,
    initial_weight: 400,
    current_weight: 1050,
    feed_cost: 0,
    other_cost: 0,
  };
  const events = [
    {
      id: "sale",
      lot_id: "lot",
      kind: "sale",
      date: today(),
      quantity: 10,
      weight: 1050,
    },
  ];
  assert.equal(lotStats(lot, events).gain, 1700);
  assert.equal(lotStats(lot, events).average, 105);
});
test("Dates use calendar arithmetic without DST displacement", () => {
  assert.equal(addDays("2026-12-01", 114), "2027-03-25");
});

test("Worker accounts validate a private password and cannot request administrator membership", () => {
  assert.throws(
    () =>
      parsePayload("create_worker", {
        name: "Ana",
        email: "ana@example.invalid",
        password: "short",
      }),
    /Contraseña/,
  );
  const parsed = parsePayload("create_worker", {
    name: "Ana",
    email: "ana@example.invalid",
    password: "ClaveLarga 123!",
    role: "Operario",
  });
  assert.equal(parsed.role, "Operario");
  assert.equal(parsed.password, "ClaveLarga 123!");
  assert.throws(
    () =>
      parsePayload("member", {
        email: "ana@example.invalid",
        role: "Administrador",
      }),
    /Rol/,
  );
});

test("Checkbox grants control consultation and registration independently", () => {
  const readOnly = ["animals.read"];
  assert.equal(canView("Operario", "animals", false, readOnly), true);
  assert.equal(canView("Operario", "finance", false, readOnly), false);
  assert.equal(canWrite("Operario", "animal", false, readOnly), false);
  const write = normalizePermissions(["maternity.write"]);
  assert.ok(write.includes("maternity.read"));
  assert.equal(canWrite("Operario", "birth", false, write), true);
  assert.equal(canWrite("Operario", "payment", false, write), false);
  assert.equal(canWrite("Operario", "member", false, ["member"]), false);
  assert.equal(canWrite(MANAGER_ROLE, "member", false, []), true);
  assert.equal(canView(MANAGER_ROLE, "administration", false, []), true);
  assert.equal(canView("Operario", "animals", false, []), false);
  assert.throws(
    () =>
      parsePayload("member", {
        email: "test@example.invalid",
        role: "Operario",
        permissions: ["member"],
      }),
    /Permisos/,
  );
});
