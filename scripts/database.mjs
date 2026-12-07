import "dotenv/config";
import pg from "pg";
import { applyMigrations } from "./lib/migrations.mjs";
const client = new pg.Client({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  connectionTimeoutMillis: 12000,
});
const dryRun = process.argv.includes("--check");
try {
  await client.connect();
  await client.query("begin");
  await client.query("set local lock_timeout='10s'");
  await client.query("set local statement_timeout='60s'");
  await applyMigrations(client);
  await client.query(dryRun ? "rollback" : "commit");
  console.log(
    dryRun
      ? "All migrations verified; changes rolled back."
      : "All application migrations applied. Existing records preserved.",
  );
} catch (error) {
  await client.query("rollback").catch(() => {});
  // Deliberately omit connection details and data from diagnostics.
  console.error("Migration failed:", error.code || error.name);
  if (error.code === "P0001") console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
