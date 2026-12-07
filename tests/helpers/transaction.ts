import "dotenv/config";
import pg from "pg";
import { applyMigrations } from "../../scripts/lib/migrations.mjs";

/** The application can commit savepoints, but never the outer test transaction. */
export async function testTransaction() {
  const client = new pg.Client({
    connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
    connectionTimeoutMillis: 12000,
  });
  await client.connect();
  try {
    await client.query("begin");
    await applyMigrations(client);
  } catch (error) {
    await client.query("rollback");
    await client.end();
    throw error;
  }
  let sequence = 0;
  const points: string[] = [];
  const wrapped = {
    async query(sql: string, values?: unknown[]) {
      if (sql === "begin") {
        const name = `operation_test_${++sequence}`;
        points.push(name);
        return client.query(`savepoint ${name}`);
      }
      if (sql === "commit") {
        await client.query("reset role");
        await client.query(
          "select set_config('porcigestion.operation_id','',true),set_config('porcigestion.farm_id','',true),set_config('porcigestion.change_phase','',true)",
        );
        return client.query(`release savepoint ${points.pop()}`);
      }
      if (sql === "rollback") {
        const name = points.pop();
        await client.query(`rollback to savepoint ${name}`);
        return client.query(`release savepoint ${name}`);
      }
      return client.query(sql, values);
    },
    release() {},
  };
  const globalPool = globalThis as unknown as { porciPool: unknown };
  const previous = globalPool.porciPool;
  globalPool.porciPool = { connect: async () => wrapped };
  return {
    client,
    async rollback() {
      try {
        await client.query("rollback");
      } finally {
        globalPool.porciPool = previous;
        await client.end();
      }
    },
  };
}
