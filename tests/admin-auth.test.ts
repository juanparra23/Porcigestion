import test from "node:test";
import assert from "node:assert/strict";
import { createConfirmedAccount } from "@/backend/infrastructure/auth/supabase-accounts";
import { credentials } from "@/backend/modules/auth/repository/supabase/credentials";
import { changePassword } from "@/backend/modules/auth/service/password";
import {
  GET as platformGet,
  POST as platformPost,
} from "@/backend/modules/platform/controller/platform";

test("Password transport verifies the current password and uses the Admin API without sending email", async () => {
  const originalFetch = globalThis.fetch;
  const names = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
  ] as const;
  const saved = names.map((name) => process.env[name]);
  const actor = {
    id: crypto.randomUUID(),
    email: "password-test@example.invalid",
  };
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://auth-test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_only";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test_only";
  let valid = true;
  globalThis.fetch = async (input, init) => {
    const url = String(input),
      body = JSON.parse(String(init?.body || "{}"));
    calls.push({ url, body });
    if (url.includes("/token?"))
      return valid
        ? Response.json({
            access_token: "fixture-token",
            refresh_token: "fixture-refresh",
            expires_in: 3600,
            token_type: "bearer",
            user: { id: actor.id, email: actor.email, aud: "authenticated" },
          })
        : Response.json(
            {
              error: "invalid_grant",
              error_description: "Invalid credentials",
            },
            { status: 400 },
          );
    assert.ok(url.endsWith(`/auth/v1/admin/users/${actor.id}`));
    return Response.json({
      id: actor.id,
      email: actor.email,
      aud: "authenticated",
    });
  };
  try {
    const input = {
      current_password: "old-password",
      password: "new-private-password",
      confirm_password: "new-private-password",
    };
    await changePassword(actor, input, credentials);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0].body, {
      email: actor.email,
      password: input.current_password,
      gotrue_meta_security: {},
    });
    assert.deepEqual(calls[1].body, { password: input.password });
    valid = false;
    calls.length = 0;
    await assert.rejects(() => changePassword(actor, input, credentials));
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
    names.forEach((name, index) => {
      if (saved[index] === undefined) delete process.env[name];
      else process.env[name] = saved[index];
    });
  }
});

test("Server-side user creation uses the Admin API, confirms email and does not send invitations", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SECRET_KEY;
  const originalLegacy = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const worker = {
    name: "Test Worker",
    email: "worker@example.invalid",
    password: "Test-only-password-123!",
    farmId: crypto.randomUUID(),
    ownerId: crypto.randomUUID(),
    requestId: crypto.randomUUID(),
  };
  const id = crypto.randomUUID();
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://auth-test.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_automated_test_only";
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    let calls = 0;
    globalThis.fetch = async (url, init) => {
      calls++;
      assert.ok(String(url).endsWith("/auth/v1/admin/users"));
      assert.equal(init?.method, "POST");
      assert.equal(
        new Headers(init?.headers).get("apikey"),
        "sb_secret_automated_test_only",
      );
      const payload = JSON.parse(String(init?.body));
      assert.equal(payload.email_confirm, true);
      assert.equal(payload.email, worker.email);
      assert.equal(payload.password, worker.password);
      assert.equal(payload.user_metadata.name, worker.name);
      assert.equal(
        payload.app_metadata.porcigestion_provision.request_id,
        worker.requestId,
      );
      assert.equal(payload.app_metadata.role, undefined);
      return Response.json({
        id,
        email: worker.email,
        app_metadata: payload.app_metadata,
        user_metadata: payload.user_metadata,
        aud: "authenticated",
        created_at: new Date().toISOString(),
      });
    };
    assert.equal(await createConfirmedAccount(worker), id);
    assert.equal(calls, 1);
    delete process.env.SUPABASE_SECRET_KEY;
    await assert.rejects(() => createConfirmedAccount(worker), /clave privada/);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [name, value] of [
      ["NEXT_PUBLIC_SUPABASE_URL", originalUrl],
      ["SUPABASE_SECRET_KEY", originalKey],
      ["SUPABASE_SERVICE_ROLE_KEY", originalLegacy],
    ])
      if (value === undefined) delete process.env[name!];
      else process.env[name!] = value;
  }
});

test("Platform endpoints reject missing identity and farm accounts before reading or writing data", async () => {
  const originalFetch = globalThis.fetch;
  const names = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "PLATFORM_ADMIN_USER_IDS",
  ] as const;
  const original = names.map((name) => process.env[name]);
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://auth-test.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY =
      "sb_publishable_test_only";
    process.env.PLATFORM_ADMIN_USER_IDS = crypto.randomUUID();
    assert.equal(
      (await platformGet(new Request("http://localhost/api/platform/farms")))
        .status,
      401,
    );
    let calls = 0;
    globalThis.fetch = async (url) => {
      calls++;
      assert.ok(String(url).endsWith("/auth/v1/user"));
      return Response.json({
        id: crypto.randomUUID(),
        email: "farm-owner@example.invalid",
        aud: "authenticated",
        user_metadata: { platform_admin: true, role: "Administrador" },
      });
    };
    const headers = { authorization: "Bearer test-token" };
    const read = await platformGet(
      new Request("http://localhost/api/platform/farms", { headers }),
    );
    assert.equal(read.status, 403);
    assert.equal(read.headers.get("cache-control"), "private, no-store");
    const write = await platformPost(
      new Request("http://localhost/api/platform/farms", {
        method: "POST",
        headers,
        body: "invalid JSON",
      }),
    );
    assert.equal(
      write.status,
      403,
      "Authorization must happen before parsing or provisioning",
    );
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
    names.forEach((name, index) => {
      if (original[index] === undefined) delete process.env[name];
      else process.env[name] = original[index];
    });
  }
});
