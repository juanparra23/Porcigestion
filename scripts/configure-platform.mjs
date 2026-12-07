import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Uso: npm.cmd run platform:admin -- correo-de-tu-cuenta");
  process.exitCode = 1;
} else {
  const client = new pg.Client({
    connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
    connectionTimeoutMillis: 12000,
  });
  try {
    await client.connect();
    const result = await client.query(
      "select id from auth.users where lower(email)=$1 and email_confirmed_at is not null",
      [email],
    );
    if (result.rows.length !== 1)
      throw new Error(
        "El correo debe corresponder a una única cuenta existente y confirmada.",
      );
    const file = path.join(process.cwd(), ".env");
    const original = await readFile(file, "utf8");
    const ids = new Set(
      (process.env.PLATFORM_ADMIN_USER_IDS || "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    );
    ids.add(result.rows[0].id);
    const line = `PLATFORM_ADMIN_USER_IDS="${[...ids].join(",")}"`;
    const updated = /^PLATFORM_ADMIN_USER_IDS\s*=/m.test(original)
      ? original.replace(/^PLATFORM_ADMIN_USER_IDS\s*=.*$/m, line)
      : `${original.trimEnd()}\n\n# Acceso privado al panel /plataforma. No usar NEXT_PUBLIC_.\n${line}\n`;
    await writeFile(file, updated, "utf8");
    console.log(
      "Cuenta existente autorizada para /plataforma en el .env local. Reinicia Next.js para cargar la configuración.",
    );
  } catch (error) {
    console.error(
      error instanceof Error && !error.message.includes("connect")
        ? error.message
        : "No se pudo verificar la cuenta. Revisa la conexión de la base.",
    );
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
