import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { migrations, migrationSql, applyMigrations } from "./migrations.mjs";

const directory = path.resolve(".backups");
export async function backupKey(create = false) {
  const configured = process.env.BACKUP_ENCRYPTION_KEY;
  if (configured) {
    if (!/^[a-f\d]{64}$/i.test(configured))
      throw new Error(
        "BACKUP_ENCRYPTION_KEY must contain 64 hexadecimal characters",
      );
    return Buffer.from(configured, "hex");
  }
  await mkdir(directory, { recursive: true });
  const keyPath = path.join(directory, "encryption.key");
  try {
    const value = (await readFile(keyPath, "utf8")).trim();
    if (!/^[a-f\d]{64}$/i.test(value))
      throw new Error("Invalid backup encryption key");
    return Buffer.from(value, "hex");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    if (!create)
      throw new Error("Restore requires the original encryption key");
    const key = randomBytes(32);
    await writeFile(keyPath, key.toString("hex"), { flag: "wx", mode: 0o600 });
    return key;
  }
}
export function encryptBackup(archive, key) {
  const nonce = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, nonce);
  const bytes = Buffer.concat([
    cipher.update(gzipSync(JSON.stringify(archive))),
    cipher.final(),
  ]);
  return Buffer.concat([
    Buffer.from("PORCI01"),
    nonce,
    cipher.getAuthTag(),
    bytes,
  ]);
}
export function decryptBackup(bytes, key) {
  if (bytes.subarray(0, 7).toString() !== "PORCI01")
    throw new Error("Unknown backup format");
  const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(7, 19));
  cipher.setAuthTag(bytes.subarray(19, 35));
  const archive = JSON.parse(
    gunzipSync(
      Buffer.concat([cipher.update(bytes.subarray(35)), cipher.final()]),
    ).toString(),
  );
  if (archive.version !== 1 || !Array.isArray(archive.tables))
    throw new Error("Invalid backup manifest");
  return archive;
}
export async function captureBackup(client) {
  await client.query("begin isolation level repeatable read read only");
  try {
    const names = (
      await client.query(
        "select tablename from pg_tables where schemaname='porcigestion' order by tablename",
      )
    ).rows
      .map((row) => row.tablename)
      .filter((name) => name !== "_prisma_migrations");
    const tables = [];
    for (const name of names) {
      if (!/^[a-z_]+$/.test(name)) throw new Error("Invalid table name");
      const rows = (await client.query(`select * from porcigestion.${name}`))
        .rows;
      tables.push({ name, rows });
    }
    const archive = {
      version: 1,
      createdAt: new Date().toISOString(),
      hasLotModel: names.includes("areas"),
      hasOperations: names.includes("operations"),
      tables,
    };
    await client.query("commit");
    return archive;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}
/** A real restore into a disposable schema. Nothing is restored over live records. */
async function restoreArchive(client, archive, persist = false) {
  const schema = persist
    ? "porcigestion"
    : `porci_restore_${randomUUID().replaceAll("-", "")}`;
  if (
    persist &&
    (
      await client.query(
        "select 1 from pg_namespace where nspname='porcigestion'",
      )
    ).rowCount
  )
    throw new Error(
      "Restore refused: the target already contains the application schema",
    );
  await client.query("begin");
  try {
    await client.query(`create schema ${schema}`);
    for (const migration of migrations) {
      if (migration.table === "areas" && !archive.hasLotModel) continue;
      if (migration.table === "operations" && !archive.hasOperations) continue;
      await client.query(
        (await migrationSql(migration)).replaceAll("porcigestion", schema),
      );
    }
    const present = (
      await client.query(
        "select tablename from pg_tables where schemaname=$1",
        [schema],
      )
    ).rows.map((row) => row.tablename);
    for (const name of present)
      await client.query(
        `alter table ${schema}."${name}" disable trigger user`,
      );
    const constraints = (
      await client.query(
        "select conrelid::regclass::text as relation,conname,condeferrable,condeferred from pg_constraint where contype='f' and connamespace=(select oid from pg_namespace where nspname=$1)",
        [schema],
      )
    ).rows;
    for (const constraint of constraints) {
      // Names come exclusively from the newly created catalog, never from the archive.
      if (
        !/^[a-z_\d.]+$/.test(constraint.relation) ||
        !/^[a-z_\d]+$/.test(constraint.conname)
      )
        throw new Error("Unexpected restore constraint");
      await client.query(
        `alter table ${constraint.relation} alter constraint "${constraint.conname}" deferrable initially deferred`,
      );
    }
    await client.query("set constraints all deferred");
    let records = 0;
    for (const table of archive.tables) {
      if (table.name === "schema_migrations") continue;
      if (!present.includes(table.name))
        throw new Error("Backup requires a different application schema");
      for (let offset = 0; offset < table.rows.length; offset += 200) {
        const batch = table.rows.slice(offset, offset + 200);
        const columns = Object.keys(batch[0]);
        if (columns.some((column) => !/^[a-z_]+$/.test(column)))
          throw new Error("Invalid backup column");
        const quoted = columns.map((column) => `"${column}"`).join(",");
        await client.query(
          `insert into ${schema}."${table.name}"(${quoted}) select ${quoted} from jsonb_populate_recordset(null::${schema}."${table.name}",$1::jsonb)`,
          [JSON.stringify(batch)],
        );
      }
      const count = Number(
        (
          await client.query(
            `select count(*) as total from ${schema}."${table.name}"`,
          )
        ).rows[0].total,
      );
      if (count !== table.rows.length)
        throw new Error("Restored record count does not match the backup");
      records += count;
    }
    await client.query("set constraints all immediate");
    for (const constraint of constraints)
      await client.query(
        `alter table ${constraint.relation} alter constraint "${constraint.conname}" ${constraint.condeferrable ? `deferrable initially ${constraint.condeferred ? "deferred" : "immediate"}` : "not deferrable"}`,
      );
    for (const name of present)
      await client.query(`alter table ${schema}."${name}" enable trigger user`);
    if (!archive.hasLotModel)
      await client.query(
        (await migrationSql(migrations[2])).replaceAll("porcigestion", schema),
      );
    if (!archive.hasOperations)
      await client.query(
        (await migrationSql(migrations[3])).replaceAll("porcigestion", schema),
      );
    if (persist) {
      // Repair identity sequence positions after loading explicit IDs.
      if (archive.hasOperations)
        await client.query(
          "select setval(pg_get_serial_sequence('porcigestion.operation_changes','id'),coalesce((select max(id) from porcigestion.operation_changes),1),exists(select 1 from porcigestion.operation_changes))",
        );
      await applyMigrations(client);
      await client.query("commit");
      return { tables: archive.tables.length, records };
    }
    await client.query("rollback");
    const remains = (
      await client.query("select 1 from pg_namespace where nspname=$1", [
        schema,
      ])
    ).rowCount;
    if (remains) throw new Error("Disposable restore schema was not removed");
    return { tables: archive.tables.length, records };
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  }
}
export const verifyRestore = (client, archive) =>
  restoreArchive(client, archive, false);
export const restoreEmptyDatabase = (client, archive) =>
  restoreArchive(client, archive, true);
