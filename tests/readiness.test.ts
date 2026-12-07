import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  encryptBackup,
  decryptBackup,
  restoreEmptyDatabase,
} from "../scripts/lib/backup.mjs";
import { changePassword } from "@/backend/modules/auth/service/password";
import { changePasswordSchema } from "@/shared/contracts/auth";
import {
  reviewOperation,
  reverseOperation,
} from "@/backend/modules/records/service/reversal";
import type { OperationRepository } from "@/backend/modules/records/repository/operations";
import type {
  CommandExecution,
  UnitOfWork,
} from "@/backend/shared/application/unit-of-work";
import { AuthorizationError, ConflictError } from "@/shared/errors";
import { resetOwnerPassword } from "@/backend/modules/platform/service/password";
import type { PlatformUnitOfWork } from "@/backend/modules/platform/repository/contracts";

test("Password changes reauthenticate before updating only the authenticated account", async () => {
  const actor = { id: crypto.randomUUID(), email: "worker@example.invalid" };
  const calls: string[] = [];
  const input = changePasswordSchema.parse({
    current_password: "old-private",
    password: "new-private-password",
    confirm_password: "new-private-password",
  });
  await changePassword(actor, input, {
    verify: async (email) => {
      calls.push(email);
    },
    change: async (id) => {
      calls.push(id);
    },
  });
  assert.deepEqual(calls, [actor.email, actor.id]);
  await assert.rejects(
    () =>
      changePassword(actor, input, {
        verify: async () => {
          throw new AuthorizationError("Invalid credentials");
        },
        change: async () => {
          throw new Error(
            "Must not update a password after failed verification",
          );
        },
      }),
    AuthorizationError,
  );
  assert.throws(() =>
    changePasswordSchema.parse({
      ...input,
      confirm_password: "different-password",
    }),
  );
});

test("Backups authenticate their ciphertext and reject changed data or a different key", () => {
  const key = randomBytes(32),
    archive = {
      version: 1,
      tables: [{ name: "lots", rows: [{ id: "private", current_count: 12 }] }],
    };
  const bytes = encryptBackup(archive, key);
  assert.ok(!bytes.includes(Buffer.from("private")));
  assert.deepEqual(decryptBackup(bytes, key), archive);
  const altered = Buffer.from(bytes);
  altered[altered.length - 1] ^= 1;
  assert.throws(() => decryptBackup(altered, key));
  assert.throws(() => decryptBackup(bytes, randomBytes(32)));
});
test("Restoration refuses a target that already contains the application schema", async () => {
  const queries: string[] = [];
  const client = {
    query: async (sql: string) => {
      queries.push(sql);
      return { rowCount: 1 };
    },
  };
  await assert.rejects(
    () => restoreEmptyDatabase(client, { version: 1, tables: [] }),
    /target already contains/,
  );
  assert.equal(queries.length, 1);
});

test("Reversals reject dependencies before writes and separate undo changes from replacement changes", async () => {
  const id = crypto.randomUUID(),
    farmId = crypto.randomUUID(),
    owner = crypto.randomUUID();
  const events: string[] = [];
  let blocked = true;
  const payload = {
    date: "2020-01-01",
    lot_id: crypto.randomUUID(),
    product_id: crypto.randomUUID(),
    quantity: 10,
  };
  const repository: OperationRepository = {
    begin: async () => {},
    complete: async () => {},
    phase: async (phase) => {
      events.push(phase);
    },
    find: async () => ({
      id,
      action: "feed",
      status: "APPLIED",
      entity_id: id,
      payload,
      reason: null,
    }),
    changes: async () => [
      {
        id: "1",
        table_name: "products",
        record_id: id,
        before_row: { stock: 20 },
        after_row: { stock: 10 },
      },
    ],
    matches: async () => true,
    hasDependents: async () => blocked,
    restore: async () => {
      events.push("restore");
    },
    reverseDerived: async () => {},
    markReversed: async () => {},
    markReplacement: async (_id, _original, _action, input) => {
      assert.equal((input as Record<string, unknown>).quantity, 5);
      assert.ok(!("password" in input));
    },
  };
  const ctx = {
    actor: { id: owner, email: "owner@example.invalid" },
    farm: { id: farmId, owner_id: owner, role: "Administrador" },
    requestId: crypto.randomUUID(),
    repositories: { operations: repository },
  } as unknown as CommandExecution;
  const input = {
    operation_id: id,
    reason: "Cantidad registrada por error",
    replacement: { ...payload, quantity: 5, password: "must-be-stripped" },
  };
  await assert.rejects(
    () => reverseOperation(input, ctx, async () => id),
    ConflictError,
  );
  assert.equal(events.length, 0);
  blocked = false;
  await reverseOperation(input, ctx, async (action, replacement) => {
    assert.equal(action, "feed");
    assert.equal(replacement.quantity, 5);
    events.push("replacement");
    return id;
  });
  assert.deepEqual(events, ["UNDO", "restore", "APPLY", "replacement"]);
  const unitOfWork = {
    run: async (work: Parameters<UnitOfWork["run"]>[0]) =>
      work({
        access: {
          membership: async () => ({
            ...ctx.farm,
            owner_id: crypto.randomUUID(),
            role: "Operario",
            permissions: [],
          }),
        },
      } as never),
  } as UnitOfWork;
  await assert.rejects(
    () => reviewOperation(ctx.actor, id, unitOfWork),
    AuthorizationError,
  );
});

test("Owner password recovery requires platform authorization and obtains the target from the farm", async () => {
  let opened = false;
  const owner = crypto.randomUUID(),
    farm = crypto.randomUUID();
  const unitOfWork = {
    run: async (work: Parameters<PlatformUnitOfWork["run"]>[0]) => {
      opened = true;
      return work({
        lock: async () => {},
        owner: async (id: string) => {
          assert.equal(id, farm);
          return owner;
        },
        passwordReset: async () => false,
      } as never);
    },
  } as PlatformUnitOfWork;
  const input = {
    requestId: crypto.randomUUID(),
    password: "private-password",
    confirm_password: "private-password",
  };
  await assert.rejects(
    async () =>
      resetOwnerPassword("worker", farm, input, {
        unitOfWork,
        isPlatformAdmin: () => false,
        credentials: {
          verify: async () => {},
          change: async () => {
            throw new Error("Forbidden password reset");
          },
        },
      }),
    AuthorizationError,
  );
  assert.equal(opened, false);
  await resetOwnerPassword("platform", farm, input, {
    unitOfWork,
    isPlatformAdmin: () => true,
    credentials: {
      verify: async () => {},
      change: async (id) => {
        assert.equal(id, owner);
      },
    },
  });
  assert.equal(opened, true);
});
