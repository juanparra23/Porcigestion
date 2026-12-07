import "server-only";
import pg from "pg";
import type { PoolClient } from "pg";
pg.types.setTypeParser(1082, (value) => value);
const globalPool = globalThis as unknown as { porciPool?: pg.Pool };
export function pool() {
  if (!process.env.DATABASE_URL)
    throw new Error("Falta configurar DATABASE_URL.");
  return (globalPool.porciPool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 12000,
  }));
}
export async function transaction<T>(
  run: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("begin");
    await client.query("set local statement_timeout = '15s'");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
