import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { lockLocal } from "./local-lock.js";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

export const folder = path.resolve(process.env.VAULT_DIR || "data");
fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
if (!process.env.DATABASE_URL) await lockLocal(folder);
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
  const pool = new pg.Pool({ connectionString: url });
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
  await db.exec(
    fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8"),
  );
  await db.transaction(async (tx) => {
    await tx.query("LOCK TABLE users IN EXCLUSIVE MODE");
    if ((await tx.query("SELECT username FROM users LIMIT 1")).rows.length)
      return;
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
      const username = role.toLowerCase() + "_demo",
        password = randomBytes(12).toString("base64url");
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
    fs.writeFileSync(
      path.join(folder, "demo-accounts.txt"),
      credentials.join("\n") + "\n",
      { mode: 0o600 },
    );
  });
}
