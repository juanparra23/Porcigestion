import "dotenv/config";
import pg from "pg";
const client = new pg.Client({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  connectionTimeoutMillis: 12000,
});
try {
  await client.connect();
  const tables = await client.query(
    "select table_schema,table_name from information_schema.tables where table_schema in ('porcigestion','auth') and table_type='BASE TABLE' order by table_schema,table_name",
  );
  const enums = await client.query(
    "select n.nspname as schema,t.typname as name from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='auth' and t.typtype='e' order by t.typname",
  );
  const counts = await client.query(
    "select (select count(*) from porcigestion.farms)::int as farms,(select count(*) from porcigestion.lots)::int as lots,(select count(*) from porcigestion.corrals)::int as corrals",
  );
  console.log(
    JSON.stringify({
      tables: tables.rows,
      enums: enums.rows,
      counts: counts.rows[0],
    }),
  );
} catch (error) {
  console.error("ORM inspection failed:", error.code || error.name);
  process.exitCode = 1;
} finally {
  await client.end();
}
