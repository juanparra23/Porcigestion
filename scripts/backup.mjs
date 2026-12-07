import "dotenv/config";
import pg from "pg";
import path from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import {
  backupKey,
  captureBackup,
  encryptBackup,
  decryptBackup,
  verifyRestore,
  restoreEmptyDatabase,
} from "./lib/backup.mjs";
pg.types.setTypeParser(1082, (value) => value);
const mode = process.argv[2] || "create";
const client = new pg.Client({
  connectionString:
    mode === "restore"
      ? process.env.RESTORE_DATABASE_URL
      : process.env.DIRECT_URL || process.env.DATABASE_URL,
  connectionTimeoutMillis: 12000,
});
try {
  if (mode === "restore" && !process.env.RESTORE_DATABASE_URL)
    throw new Error(
      "Set RESTORE_DATABASE_URL to an empty target database. Live data is never overwritten.",
    );
  await client.connect();
  const key = await backupKey(mode === "create");
  let archive;
  if (mode === "create") {
    archive = await captureBackup(client);
    const directory = path.resolve(".backups");
    await mkdir(directory, { recursive: true });
    const filename = path.join(
      directory,
      `porcigestion-${new Date().toISOString().replaceAll(":", "-")}.pgbackup`,
    );
    await writeFile(filename, encryptBackup(archive, key), {
      flag: "wx",
      mode: 0o600,
    });
    console.log(
      "Encrypted backup created:",
      path.relative(process.cwd(), filename),
    );
  } else if (["verify", "restore"].includes(mode) && process.argv[3])
    archive = decryptBackup(await readFile(path.resolve(process.argv[3])), key);
  else
    throw new Error("Use backup:create or backup:verify -- <archive.pgbackup>");
  const result =
    mode === "restore"
      ? await restoreEmptyDatabase(client, archive)
      : await verifyRestore(client, archive);
  console.log(
    mode === "restore"
      ? `Restoration completed in the empty target: ${result.tables} tables, ${result.records} records.`
      : `Restoration verified: ${result.tables} tables, ${result.records} records. Disposable schema rolled back.`,
  );
  console.log(
    "Keep the encryption key separately. Supabase Auth accounts require the provider's own backup.",
  );
} catch (error) {
  console.error(
    "Backup/restore verification failed:",
    error.code || error.message,
  );
  process.exitCode = 1;
} finally {
  await client.end();
}
