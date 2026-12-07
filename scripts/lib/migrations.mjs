import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
export const migrations = [
  {
    id: "202612010001_initial",
    file: "../../supabase/migrations/202612010001_initial.sql",
    table: "farms",
  },
  {
    id: "202612060001_team_permissions",
    file: "../../supabase/migrations/202612060001_team_permissions.sql",
    column: "permissions",
  },
  {
    id: "202612020001_lotes_corrales",
    file: "../../prisma/migrations/20261202000100_lotes_corrales/migration.sql",
    table: "areas",
  },
  {
    id: "202612070001_operational_readiness",
    file: "../../supabase/migrations/202612070001_operational_readiness.sql",
    table: "operations",
  },
];
export const migrationSql = async (migration) =>
  readFile(new URL(migration.file, import.meta.url), "utf8");
/** Call inside an existing transaction; never commit on behalf of the caller. */
export async function applyMigrations(client) {
  await client.query(
    "select pg_advisory_xact_lock(hashtext('porcigestion-migration'))",
  );
  for (const migration of migrations) {
    const sql = await migrationSql(migration);
    const present = migration.column
      ? (
          await client.query(
            "select 1 from information_schema.columns where table_schema='porcigestion' and table_name='members' and column_name=$1",
            [migration.column],
          )
        ).rowCount > 0
      : (
          await client.query("select to_regclass($1) as relation", [
            `porcigestion.${migration.table}`,
          ])
        ).rows[0].relation !== null;
    if (!present) await client.query(sql);
  }
  await client.query(
    "create table if not exists porcigestion.schema_migrations(id text primary key,checksum text not null,installed_at timestamptz not null default now())",
  );
  await client.query(
    "revoke all on porcigestion.schema_migrations from anon,authenticated",
  );
  for (const migration of migrations) {
    const checksum = createHash("sha256")
      .update(await migrationSql(migration))
      .digest("hex");
    const previous = (
      await client.query(
        "select checksum from porcigestion.schema_migrations where id=$1",
        [migration.id],
      )
    ).rows[0];
    if (previous && previous.checksum !== checksum)
      throw new Error(`Applied migration was modified: ${migration.id}`);
    await client.query(
      "insert into porcigestion.schema_migrations(id,checksum) values($1,$2) on conflict(id) do nothing",
      [migration.id, checksum],
    );
  }
}
