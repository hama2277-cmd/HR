import fs from "node:fs";
import path from "node:path";
import { lockLocal } from "../src/local-lock.js";
import { createHash } from "node:crypto";
const [action, backupArg, restoreArg] = process.argv.slice(2);
if (process.env.DATABASE_URL)
  throw Error(
    "For external PostgreSQL use pg_dump and pg_restore as described in README.",
  );
const source = path.resolve(process.env.VAULT_DIR || "data");
const backup = path.resolve(
  backupArg || "backups/" + new Date().toISOString().replaceAll(":", "-"),
);
const sha = (key) => createHash("sha256").update(key).digest("hex");
if (action === "backup") {
  if (backup === source || backup.startsWith(source + path.sep))
    throw Error("Choose a backup location outside the data directory.");
  const unlock = await lockLocal(source);
  try {
    const key = process.env.VAULT_KEY
      ? Buffer.from(process.env.VAULT_KEY, "base64")
      : fs.readFileSync(path.join(source, "vault.key"));
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.mkdirSync(backup, { mode: 0o700 });
    fs.cpSync(path.join(source, "postgres"), path.join(backup, "postgres"), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(backup, "complete.json"),
      JSON.stringify({ key: sha(key) }),
    );
    console.log("Snapshot saved:", backup, "Keep the original key separately.");
  } finally {
    await unlock();
  }
} else if (action === "restore" && backupArg && restoreArg) {
  const target = path.resolve(restoreArg);
  const key = process.env.VAULT_KEY
    ? Buffer.from(process.env.VAULT_KEY, "base64")
    : fs.readFileSync(path.join(source, "vault.key"));
  if (
    sha(key) !==
    JSON.parse(fs.readFileSync(path.join(backup, "complete.json"))).key
  )
    throw Error("Original encryption key required.");
  if (target === backup || target.startsWith(backup + path.sep))
    throw Error("Choose a fresh directory outside the snapshot.");
  fs.mkdirSync(target, { mode: 0o700 });
  try {
    fs.cpSync(path.join(backup, "postgres"), path.join(target, "postgres"), {
      recursive: true,
    });
    fs.writeFileSync(path.join(target, "vault.key"), key, { mode: 0o600 });
  } catch (e) {
    fs.rmSync(target, { recursive: true, force: true });
    throw e;
  }
  console.log(
    "Restored. Set VAULT_DIR to",
    target,
    "and sign in with the original accounts.",
  );
} else
  throw Error(
    "Use npm run backup or npm run restore -- <backup-directory> <new-data-directory>.",
  );
