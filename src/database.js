import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { lockLocal } from "./local-lock.js";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

export const folder = path.resolve(process.env.VAULT_DIR || "data");
if (!process.env.DATABASE_URL) {
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  await lockLocal(folder);
}
function installKey() {
  const filename = path.join(folder, "vault.key");
  if (!fs.existsSync(filename)) {
    if (fs.existsSync(path.join(folder, "postgres", "PG_VERSION")))
      throw Error("Restore the original vault.key before starting.");
    fs.writeFileSync(filename, randomBytes(32), { flag: "wx", mode: 0o600 });
  }
  return fs.readFileSync(filename);
}
if (process.env.DATABASE_URL && !process.env.VAULT_KEY)
  throw Error("Set VAULT_KEY for external PostgreSQL.");
const key = process.env.VAULT_KEY
  ? Buffer.from(process.env.VAULT_KEY, "base64")
  : installKey();
if (key.length !== 32)
  throw Error("VAULT_KEY must contain 32 base64-encoded bytes.");
export function seal(value) {
  const nonce = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, nonce);
  const body = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]).toString("base64");
}
export function open(value) {
  const raw = Buffer.from(value, "base64"),
    cipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
  cipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([cipher.update(raw.subarray(28)), cipher.final()]),
  );
}
function external(url) {
  // Serverless functions should use one application-side connection per warm instance.
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PGPOOL_MAX || 1),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
  });
  return {
    query: pool.query.bind(pool),
    exec: pool.query.bind(pool),
    close: () => pool.end(),
    async transaction(fn) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const value = await fn(c);
        await c.query("COMMIT");
        return value;
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      } finally {
        c.release();
      }
    },
  };
}
export const db = process.env.DATABASE_URL
  ? external(process.env.DATABASE_URL)
  : new PGlite(path.join(folder, "postgres"));
export const departments = [
  "Computer Science",
  "Administration",
  "Finance",
  "Student Affairs",
];
export const positions = [
  "Lecturer",
  "Research Assistant",
  "Coordinator",
  "Office Assistant",
  "Accountant",
  "Budget Analyst",
  "Student Advisor",
  "Program Officer",
];
export const types = ["Full-Time", "Part-Time", "Visiting"];
export const roles = ["Officer", "Manager", "Admin"];
export async function initialize() {
  if (process.env.SKIP_SCHEMA_INIT !== "true") {
    await db.exec(
      fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8"),
    );
  }
  await db.transaction(async (tx) => {
    await tx.query("LOCK TABLE users IN EXCLUSIVE MODE");
    const existingUsers = (
      await tx.query("SELECT username FROM users LIMIT 1")
    ).rows.length > 0;
    if (existingUsers) {
      // On Vercel, optionally synchronize the three demo accounts from encrypted
      // environment variables. This also clears failed-login lockouts after a reset.
      if (process.env.VERCEL === "1" && process.env.SYNC_DEMO_PASSWORDS === "true") {
        for (const role of roles) {
          const username = role.toLowerCase() + "_demo";
          const passwordEnv = "INITIAL_" + role.toUpperCase() + "_PASSWORD";
          const password = process.env[passwordEnv];
          if (
            typeof password !== "string" ||
            password.length < 10 ||
            Buffer.byteLength(password) > 72
          ) {
            throw Error(
              `Set ${passwordEnv} to a password of 10–72 bytes.`,
            );
          }
          await tx.query(
            "INSERT INTO roles(name) VALUES($1) ON CONFLICT(name) DO NOTHING",
            [role],
          );
          await tx.query(
            "INSERT INTO users(username,role,password_hash,failed_attempts) VALUES($1,$2,$3,0) ON CONFLICT(username) DO UPDATE SET role=EXCLUDED.role,password_hash=EXCLUDED.password_hash,failed_attempts=0",
            [username, role, await bcrypt.hash(password, 10)],
          );
        }
      }
      return;
    }
    for (const [table, values] of [
      ["departments", departments],
      ["positions", positions],
      ["roles", roles],
    ]) {
      for (const value of values)
        await tx.query("INSERT INTO " + table + " VALUES ($1)", [value]);
    }
    const credentials = [];
    for (const role of roles) {
      const username = role.toLowerCase() + "_demo";
      const passwordEnv = "INITIAL_" + role.toUpperCase() + "_PASSWORD";
      const password =
        process.env.VERCEL === "1"
          ? process.env[passwordEnv]
          : randomBytes(18).toString("base64url");
      if (
        typeof password !== "string" ||
        password.length < 10 ||
        Buffer.byteLength(password) > 72
      ) {
        throw Error(
          `Set ${passwordEnv} to a password of 10–72 bytes before first production launch.`,
        );
      }
      await tx.query(
        "INSERT INTO users(username,role,password_hash) VALUES($1,$2,$3)",
        [username, role, await bcrypt.hash(password, 10)],
      );
      credentials.push(username + "  " + password);
    }
    const first = [
      "Soran",
      "Lana",
      "Dara",
      "Vian",
      "Aram",
      "Rojin",
      "Alan",
      "Narin",
      "Hemin",
      "Tara",
    ];
    const last = ["Karim", "Azad", "Hama", "Rauf", "Salih"];
    for (let i = 0; i < 50; i++) {
      const id = "QIU-STF-" + String(i + 1).padStart(3, "0"),
        dep = i % 4;
      await tx.query(
        "INSERT INTO staff_profiles(staff_id,name,department,position,employment_type,private_fields) VALUES($1,$2,$3,$4,$5,$6)",
        [
          id,
          first[i % 10] + " " + last[Math.floor(i / 10)],
          departments[dep],
          positions[2 * dep + (Math.floor(i / 4) % 2)],
          types[i % 3],
          seal({
            email: "sample" + (i + 1) + "@example.invalid",
            phone: "+1 202 555 01" + String(i).padStart(2, "0"),
            contract_start: "2026-09-01",
            contract_end: "2027-08-31",
          }),
        ],
      );
    }
    // Local demo credentials are stored with restrictive file permissions.
    // Production passwords remain in Vercel's encrypted environment variables.
    if (process.env.VERCEL !== "1") {
      fs.writeFileSync(
        path.join(folder, "demo-accounts.txt"),
        credentials.join("\n") + "\n",
        { mode: 0o600 },
      );
    }
  });
}
