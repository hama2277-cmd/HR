import { PGlite } from "@electric-sql/pglite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "profilevault-"));
const env = {
  ...process.env,
  PORT: "0",
  HOST: "127.0.0.1",
  VAULT_DIR: path.join(temp, "data"),
  DATABASE_URL: "",
  VAULT_KEY: "",
  COOKIE_SECURE: "false",
  NO_PROXY: "127.0.0.1",
  no_proxy: "127.0.0.1",
  NODE_USE_ENV_PROXY: "0",
};
let server, url, accounts;
async function start(dir = env.VAULT_DIR) {
  server = spawn(process.execPath, ["src/server.js"], {
    env: { ...env, VAULT_DIR: dir },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const early = once(server, "exit").then(([code]) => {
    throw Error("Server stopped: " + code);
  });
  await Promise.race([
    early,
    (async () => {
      for await (const chunk of server.stdout) {
        const m = chunk.toString().match(/ready at (http:\/\/[^ ]+)/);
        if (m) {
          url = m[1];
          break;
        }
      }
    })(),
  ]);
}
async function stop() {
  if (server && server.exitCode === null) {
    const done = once(server, "exit");
    server.kill("SIGTERM");
    await done;
  }
  server = null;
}
async function req(route, method = "GET", data, token) {
  const res = await fetch(url + "/api/" + route, {
    method,
    headers: {
      ...(token ? { cookie: token } : {}),
      ...(data ? { "content-type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return {
    s: res.status,
    v: res.headers.get("content-type")?.includes("json")
      ? await res.json()
      : await res.text(),
    cookie: res.headers.get("set-cookie")?.split(";")[0],
  };
}
async function login(username, password = accounts[username]) {
  return req("auth/login", "POST", { username, password });
}
test("directory, privacy, authentication, audit and recovery", async (t) => {
  t.after(async () => {
    await stop();
    fs.rmSync(temp, { recursive: true, force: true });
  });
  await start();
  accounts = Object.fromEntries(
    fs
      .readFileSync(path.join(env.VAULT_DIR, "demo-accounts.txt"), "utf8")
      .trim()
      .split("\n")
      .map((l) => l.trim().split(/\s+/)),
  );
  const officer = (await login("officer_demo")).cookie,
    manager = (await login("manager_demo")).cookie,
    admin = (await login("admin_demo")).cookie;
  assert.equal((await req("profiles")).s, 401);
  assert.equal((await req("profiles", "GET", null, officer)).v.length, 50);
  assert.equal(
    (await req("profiles/QIU-STF-001", "GET", null, officer)).v.email,
    undefined,
  );
  assert.match(
    (await req("profiles/QIU-STF-001", "GET", null, manager)).v.email,
    /example.invalid/,
  );
  for (const route of ["audit-logs", "admin/users", "export"])
    assert.equal((await req(route, "GET", null, officer)).s, 403);
  const profile = {
    staff_id: "QIU-STF-051",
    name: "Sample Tester",
    department: "Finance",
    position: "Accountant",
    employment_type: "Visiting",
  };
  assert.equal(
    (await req("profiles", "POST", { ...profile, email: "bad" }, manager)).s,
    400,
  );
  assert.equal((await req("profiles", "POST", profile, officer)).s, 201);
  assert.equal((await req("profiles", "POST", profile, officer)).s, 409);
  const edit = { ...profile, name: "Sample Changed", revision: 1 };
  assert.equal(
    (await req("profiles/" + profile.staff_id, "PUT", edit, officer)).s,
    403,
  );
  assert.equal(
    (await req("profiles/" + profile.staff_id, "PUT", edit, manager)).s,
    200,
  );
  assert.equal(
    (await req("profiles/" + profile.staff_id, "PUT", edit, manager)).s,
    409,
  );
  assert.equal(
    (
      await req(
        "profiles?q=CHANG&department=Finance&employment_type=Visiting",
        "GET",
        null,
        officer,
      )
    ).v.length,
    1,
  );
  assert.match(
    (await req("export?q=CHANG", "GET", null, manager)).v,
    /Sample Changed/,
  );
  assert.equal(
    (
      await req(
        "profiles/" + profile.staff_id + "/archive",
        "POST",
        { revision: 2 },
        manager,
      )
    ).s,
    200,
  );
  assert.equal(
    (await req("profiles?status=Archived", "GET", null, manager)).v.length,
    1,
  );
  assert.equal((await req("profiles", "GET", null, officer)).v.length, 50);
  // Sprint 2 linked workflow: officer submits a correction; manager decides.
  assert.equal((await req("change-requests", "GET", null, officer)).s, 200);
  assert.equal(
    (await req("change-requests", "POST", {
      staff_id: "QIU-STF-001",
      field: "position",
      requested_value: "Research Assistant",
      reason: "The department confirmed this position correction.",
    }, manager)).s,
    403,
  );
  assert.equal(
    (await req("change-requests", "POST", {
      staff_id: "QIU-STF-001",
      field: "position",
      requested_value: "Not a real position",
      reason: "The department confirmed this position correction.",
    }, officer)).s,
    400,
  );
  assert.equal(
    (await req("change-requests", "POST", {
      staff_id: "QIU-STF-001",
      field: "position",
      requested_value: "Research Assistant",
      reason: "Short",
    }, officer)).s,
    400,
  );
  const submitted = await req("change-requests", "POST", {
    staff_id: "QIU-STF-001",
    field: "position",
    requested_value: "Research Assistant",
    reason: "The department confirmed this position correction.",
  }, officer);
  assert.equal(submitted.s, 201);
  const requestId = submitted.v.id;
  assert.equal((await req(`change-requests/${requestId}/review`, "POST", { decision: "Approved" }, officer)).s, 403);
  assert.equal((await req("change-requests", "GET", null, officer)).v[0].status, "Pending");
  assert.equal((await req("change-requests", "GET", null, manager)).v[0].id, requestId);
  assert.equal((await req("change-requests?status=Pending&field=position&q=QIU-STF-001", "GET", null, manager)).v.length, 1);
  assert.equal((await req("change-requests?status=Invalid", "GET", null, manager)).s, 400);
  assert.equal((await req("change-requests/summary", "GET", null, officer)).v.Pending, 1);
  assert.equal((await req("change-requests/summary", "GET", null, manager)).v.Pending, 1);
  assert.equal((await req("change-requests", "GET", null, admin)).s, 403);
  assert.equal((await req("feedback", "POST", { workflow: "Manager review", rating: 6, comment: "The review form needs clearer labels." }, officer)).s, 400);
  assert.equal((await req("feedback", "POST", { workflow: "Manager review", rating: 4, comment: "Too short" }, officer)).s, 400);
  assert.equal((await req("feedback", "POST", { workflow: "Unknown workflow", rating: 4, comment: "The review form needs clearer labels." }, officer)).s, 400);
  const feedback = await req("feedback", "POST", { workflow: "Profile correction request", rating: 4, comment: "The request form is clear, but status filters should be easier to find." , role: "Admin"}, officer);
  assert.equal(feedback.s, 201);
  assert.equal((await req("feedback", "GET", null, officer)).s, 403);
  const managerFeedback = await req("feedback", "GET", null, manager);
  assert.equal(managerFeedback.s, 200);
  assert.equal(managerFeedback.v.length, 1);
  assert.equal(managerFeedback.v[0].role, "Officer");
  assert.equal(managerFeedback.v[0].submitted_by, undefined);
  assert.equal((await req("feedback", "POST", { workflow: "Manager review", rating: 5, comment: "The manager review queue is easy to understand." }, admin)).s, 403);
  assert.equal((await req("admin/users", "POST", { username: "short_pass", role: "Officer", password: "Short1234" }, admin)).s, 400);
  assert.equal((await req("admin/users", "POST", { username: "other_officer", role: "Officer", password: "Other12345" }, admin)).s, 201);
  const otherOfficer = (await login("other_officer", "Other12345")).cookie;
  assert.equal((await req("change-requests", "GET", null, otherOfficer)).v.length, 0);
  assert.equal((await req("change-requests/summary", "GET", null, otherOfficer)).v.Pending, 0);
  assert.equal((await req(`change-requests/${requestId}/review`, "POST", { decision: "Approved", decision_note: "Checked against the synthetic department record." }, manager)).s, 200);
  assert.equal((await req(`change-requests/${requestId}/review`, "POST", { decision: "Rejected" }, manager)).s, 409);
  assert.equal((await req("profiles/QIU-STF-001", "GET", null, officer)).v.position, "Research Assistant");
  assert.equal((await req("change-requests", "GET", null, manager)).v[0].status, "Approved");
  const rejected = await req("change-requests", "POST", {
    staff_id: "QIU-STF-001",
    field: "name",
    requested_value: "Soran K. Karim",
    reason: "The submitted spelling needs further evidence.",
  }, officer);
  assert.equal(rejected.s, 201);
  assert.equal((await req(`change-requests/${rejected.v.id}/review`, "POST", { decision: "Rejected", decision_note: "No" }, manager)).s, 400);
  assert.equal((await req(`change-requests/${rejected.v.id}/review`, "POST", { decision: "Rejected", decision_note: "Please verify the source record first." }, manager)).s, 200);
  assert.equal((await req("change-requests?status=Rejected&field=name&q=Soran", "GET", null, manager)).v.length, 1);
  assert.deepEqual((await req("change-requests/summary", "GET", null, manager)).v, { Pending: 0, Approved: 1, Rejected: 1 });
  assert.equal((await req("change-requests", "GET", null, manager)).v[0].status, "Rejected");
  assert.equal((await req("profiles/QIU-STF-001", "GET", null, officer)).v.name, "Soran Karim");
  const logs = (await req("audit-logs", "GET", null, manager)).v;
  assert.deepEqual(
    logs.map((r) => r.action),
    ["Request rejected #2", "Request approved #1", "Archived", "Edited", "Created"],
  );
  assert.deepEqual(logs[3].changes, [
    { field: "name", from: "Sample Tester", to: "Sample Changed" },
  ]);
  assert.deepEqual(logs[1].changes, [
    { field: "position", from: "Lecturer", to: "Research Assistant" },
  ]);
  assert.deepEqual(logs[0].changes, [
    { field: "request_status", from: "Pending", to: "Rejected" },
  ]);
  const target = (await req("profiles/QIU-STF-002", "GET", null, manager)).v;
  const stale = await req("change-requests", "POST", {
    staff_id: target.staff_id,
    field: "position",
    requested_value: "Office Assistant",
    reason: "The fictional department record needs checking.",
  }, officer);
  assert.equal(stale.s, 201);
  assert.equal((await req("profiles/QIU-STF-002", "PUT", {
    staff_id: target.staff_id,
    name: "Lana Azad Updated",
    department: target.department,
    position: target.position,
    employment_type: target.employment_type,
    revision: target.revision,
  }, manager)).s, 200);
  assert.equal((await req(`change-requests/${stale.v.id}/review`, "POST", { decision: "Approved" }, manager)).s, 409);
  for (let i = 1; i <= 5; i++)
    assert.equal((await login("officer_demo", "wrong")).s, i === 5 ? 423 : 401);
  assert.equal((await login("officer_demo")).s, 423);
  assert.equal(
    (await req("admin/users/officer_demo", "PUT", { role: "Officer" }, admin))
      .s,
    200,
  );
  assert.equal((await login("officer_demo")).s, 200);
  assert.equal((await req("auth/logout", "POST", {}, manager)).s, 200);
  assert.equal((await req("me", "GET", null, manager)).s, 401);
  await stop();
  const backup = path.join(temp, "snapshot"),
    restored = path.join(temp, "restored");
  for (const args of [
    ["backup", backup],
    ["restore", backup, restored],
  ])
    execFileSync(process.execPath, ["scripts/storage.js", ...args], { env });
  const fixture = new PGlite(path.join(restored, "postgres"));
  try {
    const hash = (
      await fixture.query("SELECT password_hash FROM users LIMIT 1")
    ).rows[0].password_hash;
    assert.match(hash, /^\$2[ab]\$10\$/);
    const ciphertext = (
      await fixture.query("SELECT private_fields FROM staff_profiles LIMIT 1")
    ).rows[0].private_fields;
    assert.ok(!ciphertext.includes("example.invalid"));
    await fixture.query(
      "UPDATE sessions SET touched=now()-interval '31 minutes'",
    );
    await fixture.query(
      `INSERT INTO staff_profiles(staff_id,name,department,position,employment_type,private_fields)
      SELECT 'QIU-STF-' || i, 'Load sample ' || i,'Finance','Accountant','Full-Time',$1
      FROM generate_series(1000,1449) AS i`,
      [ciphertext],
    );
  } finally {
    await fixture.close();
  }
  await start(restored);
  assert.equal((await req("me", "GET", null, admin)).s, 401);
  const token = (await login("manager_demo")).cookie;
  const started = performance.now();
  assert.equal((await req("profiles", "GET", null, token)).v.length, 500);
  assert.ok(
    performance.now() - started < 2000,
    "500-row directory API took over two seconds",
  );
  assert.equal(
    (await req("profiles?status=Archived", "GET", null, token)).v[0].staff_id,
    profile.staff_id,
  );
  assert.match(
    (await req("profiles/QIU-STF-001", "GET", null, token)).v.email,
    /example.invalid/,
  );
});
