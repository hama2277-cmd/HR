import express from "express";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { build } from "esbuild";
import path from "node:path";
import clientBundle from "./frontend-bundle.js";
import {
  db,
  initialize,
  open,
  seal,
  departments,
  positions,
  types,
  roles,
  folder,
} from "./database.js";
await initialize();
if (process.env.VERCEL !== "1") {
  await build({
    entryPoints: ["src/app.jsx"],
    bundle: true,
    minify: true,
    outfile: "public/app.js",
    define: { "process.env.NODE_ENV": '"production"' },
  });
}
const app = express(),
  cookie = "vault_session";
const error = (status, message) =>
  Object.assign(new Error(message), { status });
const deny = () => error(403, "Your role does not have access to this action.");
const locked =
  "Account locked due to 5 failed attempts. Please contact the QIU System Administrator.";
const digest = (x) => createHash("sha256").update(x).digest("hex");
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'; form-action 'self'",
  });
  if (req.path.startsWith("/api")) res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    !req.is("application/json")
  )
    return res.status(415).json({ message: "JSON required." });
  next();
});
app.use(express.json({ limit: "16kb" }));
const opts = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.COOKIE_SECURE === "true",
  path: "/",
};
app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    password.length > 256
  )
    throw error(400, "Enter your username and password.");

  // Recovery for demo logins: if the submitted password matches the Vercel
  // secret, upsert its hash before checking the session table. This avoids
  // stale/missing demo hashes on recycled or separately initialized instances.
  const demoRole = {
    officer_demo: "Officer",
    manager_demo: "Manager",
    admin_demo: "Admin",
  }[username];
  if (demoRole) {
    const configuredPassword =
      process.env["INITIAL_" + demoRole.toUpperCase() + "_PASSWORD"];
    if (configuredPassword && password === configuredPassword) {
      await db.query(
        "INSERT INTO roles(name) VALUES($1) ON CONFLICT(name) DO NOTHING",
        [demoRole],
      );
      await db.query(
        "INSERT INTO users(username,role,password_hash,failed_attempts) VALUES($1,$2,$3,0) ON CONFLICT(username) DO UPDATE SET role=EXCLUDED.role,password_hash=EXCLUDED.password_hash,failed_attempts=0",
        [username, demoRole, await bcrypt.hash(configuredPassword, 10)],
      );
    }
  }

  const result = await db.transaction(async (tx) => {
    const u = (
      await tx.query("SELECT * FROM users WHERE username=$1 FOR UPDATE", [
        username,
      ])
    ).rows[0];
    if (u?.failed_attempts >= 5) return 423;
    if (!u || !(await bcrypt.compare(password, u.password_hash))) {
      if (u)
        await tx.query(
          "UPDATE users SET failed_attempts=failed_attempts+1 WHERE username=$1",
          [username],
        );
      return u?.failed_attempts === 4 ? 423 : 401;
    }
    await tx.query("UPDATE users SET failed_attempts=0 WHERE username=$1", [
      username,
    ]);
    await tx.query(
      "DELETE FROM sessions WHERE touched <= now()-interval '30 minutes'",
    );
    const token = randomBytes(32).toString("hex");
    await tx.query("INSERT INTO sessions(token,username) VALUES($1,$2)", [
      digest(token),
      username,
    ]);
    return { token, role: u.role };
  });
  if (typeof result === "number")
    throw error(
      result,
      result === 423 ? locked : "Username or password is incorrect.",
    );
  res.cookie(cookie, result.token, opts).json({ username, role: result.role });
});
app.use("/api", async (req, res, next) => {
  const token = (req.headers.cookie || "").match(
    /(?:^|; *)vault_session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  if (token) {
    req.token = digest(token);
    req.user = (
      await db.query(
        "UPDATE sessions s SET touched=now() FROM users u WHERE s.username=u.username AND token=$1 AND touched>now()-interval '30 minutes' AND u.failed_attempts<5 RETURNING u.username,u.role",
        [req.token],
      )
    ).rows[0];
  }
  if (!req.user) throw error(401, "Please sign in to continue.");
  next();
});
const allow =
  (...allowed) =>
  (req, res, next) =>
    allowed.includes(req.user.role) ? next() : next(deny());
app.get("/api/me", (req, res) => res.json(req.user));
app.post("/api/auth/logout", async (req, res) => {
  await db.query("DELETE FROM sessions WHERE token=$1", [req.token]);
  res.clearCookie(cookie, opts).json({ ok: true });
});
app.get("/api/options", (req, res) =>
  res.json({ departments, positions, types, roles }),
);
const fields = [
  "staff_id",
  "name",
  "department",
  "position",
  "employment_type",
  "status",
  "updated_at",
  "revision",
];
const privateKeys = ["email", "phone", "contract_start", "contract_end"];
async function listing(query) {
  const conditions = [],
    args = [];
  for (const [key, values] of [
    ["department", departments],
    ["position", positions],
    ["employment_type", types],
    ["status", ["Active", "Archived"]],
  ]) {
    const val = query[key] || (key === "status" ? "Active" : "");
    if (!val) continue;
    if (!values.includes(val)) throw error(400, "Invalid filter.");
    args.push(val);
    conditions.push(key + "=$" + args.length);
  }
  if (query.q) {
    args.push(String(query.q).toLowerCase().trim());
    conditions.push(
      "(strpos(lower(name),$" +
        args.length +
        ")>0 OR strpos(lower(staff_id),$" +
        args.length +
        ")>0)",
    );
  }
  return (
    await db.query(
      "SELECT " +
        fields.join(",") +
        " FROM staff_profiles WHERE " +
        conditions.join(" AND ") +
        " ORDER BY name,staff_id",
      args,
    )
  ).rows;
}
app.get("/api/profiles", async (req, res) =>
  res.json(await listing(req.query)),
);
app.get("/api/export", allow("Manager"), async (req, res) => {
  const rows = await listing(req.query),
    cols = fields.slice(0, 6);
  const escape = (v) =>
    '"' +
    String(v)
      .replace(/^(?=[=+@\-\t\r])/, "'")
      .replaceAll('"', '""') +
    '"';
  res
    .attachment("staff-directory.csv")
    .type("text/csv")
    .send(
      "\uFEFF" +
        [cols, ...rows.map((r) => cols.map((k) => r[k]))]
          .map((row) => row.map(escape).join(","))
          .join("\r\n"),
    );
});
app.get("/api/profiles/:id", async (req, res) => {
  const row = (
    await db.query("SELECT * FROM staff_profiles WHERE staff_id=$1", [
      req.params.id,
    ])
  ).rows[0];
  if (!row) throw error(404, "Profile not found.");
  const { private_fields, ...publicData } = row;
  res.json(
    req.user.role === "Manager"
      ? { ...publicData, ...open(private_fields) }
      : publicData,
  );
});
function clean(input, manager) {
  const data = {};
  for (const k of [
    "staff_id",
    "name",
    "department",
    "position",
    "employment_type",
    ...(manager ? privateKeys : []),
  ]) {
    const v = input[k] ?? "";
    if (typeof v !== "string" || v.length > 150)
      throw error(400, "Invalid " + k);
    data[k] = v.trim();
  }
  if (
    !/^QIU-STF-[0-9]{3,8}$/.test(data.staff_id) ||
    !data.name ||
    !departments.includes(data.department) ||
    !positions.includes(data.position) ||
    !types.includes(data.employment_type)
  )
    throw error(400, "Check staff ID, name and employment details.");
  if (!manager && privateKeys.some((k) => k in input)) throw deny();
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
    throw error(400, "Enter a valid email address.");
  if (data.phone && !/^\+?[\d ()-]{7,22}$/.test(data.phone))
    throw error(400, "Enter a valid phone number.");
  for (const k of ["contract_start", "contract_end"]) {
    if (
      data[k] &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(data[k]) ||
        Number.isNaN(Date.parse(data[k])) ||
        new Date(data[k]).toISOString().slice(0, 10) !== data[k])
    )
      throw error(400, "Enter a valid contract date.");
  }
  if (
    data.contract_start &&
    data.contract_end &&
    data.contract_end < data.contract_start
  )
    throw error(400, "Contract end must follow its start.");
  return data;
}
async function audit(tx, req, id, action, changes) {
  await tx.query(
    "INSERT INTO audit_logs(actor,staff_id,action,changes) VALUES($1,$2,$3,$4)",
    [req.user.username, id, action, seal(changes)],
  );
}
app.post("/api/profiles", allow("Officer", "Manager"), async (req, res) => {
  const data = clean(req.body, req.user.role === "Manager"),
    priv = Object.fromEntries(privateKeys.map((k) => [k, data[k] || ""]));
  await db.transaction(async (tx) => {
    await tx.query(
      "INSERT INTO staff_profiles(staff_id,name,department,position,employment_type,private_fields) VALUES($1,$2,$3,$4,$5,$6)",
      [
        data.staff_id,
        data.name,
        data.department,
        data.position,
        data.employment_type,
        seal(priv),
      ],
    );
    await audit(
      tx,
      req,
      data.staff_id,
      "Created",
      Object.entries({ ...data, status: "Active" }).map(([field, to]) => ({
        field,
        from: null,
        to,
      })),
    );
  });
  res.status(201).json({ id: data.staff_id });
});
async function change(req, res, archive) {
  await db.transaction(async (tx) => {
    const prev = (
      await tx.query(
        "SELECT * FROM staff_profiles WHERE staff_id=$1 FOR UPDATE",
        [req.params.id],
      )
    ).rows[0];
    if (!prev) throw error(404, "Profile not found.");
    if (prev.revision !== req.body.revision || prev.status === "Archived")
      throw error(409, "This profile changed. Reopen it before continuing.");
    let changes = [];
    if (archive) {
      await tx.query(
        "UPDATE staff_profiles SET status='Archived',revision=revision+1,updated_at=now() WHERE staff_id=$1",
        [prev.staff_id],
      );
      changes = [{ field: "status", from: prev.status, to: "Archived" }];
    } else {
      const priv = open(prev.private_fields),
        before = { ...prev, ...priv };
      const data = clean(
        { ...req.body, staff_id: prev.staff_id },
        req.user.role === "Manager",
      );
      for (const [field, to] of Object.entries(data))
        if (to !== (before[field] ?? ""))
          changes.push({ field, from: before[field] ?? "", to });
      if (!changes.length) return;
      for (const k of privateKeys) if (k in data) priv[k] = data[k];
      await tx.query(
        "UPDATE staff_profiles SET name=$2,department=$3,position=$4,employment_type=$5,private_fields=$6,updated_at=now(),revision=revision+1 WHERE staff_id=$1",
        [
          prev.staff_id,
          data.name,
          data.department,
          data.position,
          data.employment_type,
          seal(priv),
        ],
      );
    }
    await audit(
      tx,
      req,
      prev.staff_id,
      archive ? "Archived" : "Edited",
      changes,
    );
  });
  res.json({ ok: true });
}
app.put("/api/profiles/:id", allow("Manager"), (req, res) =>
  change(req, res, false),
);
app.post("/api/profiles/:id/archive", allow("Manager"), (req, res) =>
  change(req, res, true),
);
// Sprint 2: request-and-review workflow for staff profile corrections.
const requestFields = ["name", "department", "position", "employment_type"];
function validateRequestedValue(field, value) {
  if (typeof value !== "string" || !value.trim() || value.length > 120)
    throw error(400, "Enter a valid requested value.");
  const v = value.trim();
  const valid =
    field === "department" ? departments.includes(v) :
    field === "position" ? positions.includes(v) :
    field === "employment_type" ? types.includes(v) :
    field === "name" ? v.length >= 2 && v.length <= 120 : false;
  if (!valid) throw error(400, "Choose a valid value for the selected field.");
  return v;
}
app.get("/api/change-requests", allow("Officer", "Manager"), async (req, res) => {
  const ownOnly = req.user.role === "Officer";
  const { status = "", field = "", q = "" } = req.query;
  if (status && !["Pending", "Approved", "Rejected"].includes(status))
    throw error(400, "Choose a valid request status.");
  if (field && !requestFields.includes(field))
    throw error(400, "Choose a valid request field.");
  if (typeof q !== "string" || q.trim().length > 100)
    throw error(400, "Search text must be 100 characters or fewer.");
  const rows = (await db.query(
    `SELECT r.*, p.name AS staff_name
       FROM profile_change_requests r
       JOIN staff_profiles p ON p.staff_id=r.staff_id
      WHERE ($1=false OR r.requester=$2)
        AND ($3='' OR r.status=$3)
        AND ($4='' OR r.field=$4)
        AND ($5='' OR strpos(lower(p.name),$5)>0
             OR strpos(lower(p.staff_id),$5)>0
             OR strpos(lower(r.requester),$5)>0
             OR strpos(lower(r.requested_value),$5)>0)
      ORDER BY CASE WHEN r.status='Pending' THEN 0 ELSE 1 END, r.created_at DESC`,
    [ownOnly, req.user.username, status, field, q.trim().toLowerCase()],
  )).rows;
  res.json(rows);
});
app.get("/api/change-requests/summary", allow("Officer", "Manager"), async (req, res) => {
  const ownOnly = req.user.role === "Officer";
  const rows = (await db.query(
    `SELECT status, count(*)::int AS total
       FROM profile_change_requests
      WHERE ($1=false OR requester=$2)
      GROUP BY status`,
    [ownOnly, req.user.username],
  )).rows;
  const summary = { Pending: 0, Approved: 0, Rejected: 0 };
  for (const row of rows) summary[row.status] = row.total;
  res.json(summary);
});
app.post("/api/change-requests", allow("Officer"), async (req, res) => {
  const { staff_id, field, requested_value, reason } = req.body || {};
  if (typeof staff_id !== "string" || !/^QIU-STF-[0-9]{3,8}$/.test(staff_id))
    throw error(400, "Choose a valid staff profile.");
  if (!requestFields.includes(field)) throw error(400, "Choose a valid field.");
  if (typeof reason !== "string" || reason.trim().length < 12 || reason.trim().length > 500)
    throw error(400, "Explain the reason in 12 to 500 characters.");
  const value = validateRequestedValue(field, requested_value);
  const result = await db.transaction(async (tx) => {
    const profile = (await tx.query(
      "SELECT staff_id,name,department,position,employment_type,status,revision FROM staff_profiles WHERE staff_id=$1 FOR UPDATE",
      [staff_id],
    )).rows[0];
    if (!profile || profile.status !== "Active") throw error(404, "Active staff profile not found.");
    if (profile[field] === value) throw error(400, "The requested value is already on this profile.");
    return (await tx.query(
      `INSERT INTO profile_change_requests
        (staff_id,requester,field,from_value,requested_value,reason,profile_revision)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [staff_id, req.user.username, field, profile[field], value, reason.trim(), profile.revision],
    )).rows[0];
  });
  res.status(201).json({ id: result.id, message: "Change request submitted for manager review." });
});
app.post("/api/change-requests/:id/review", allow("Manager"), async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) throw error(400, "Invalid request identifier.");
  const { decision, decision_note = "" } = req.body || {};
  if (!["Approved", "Rejected"].includes(decision)) throw error(400, "Choose approve or reject.");
  if (typeof decision_note !== "string" || decision_note.trim().length > 300)
    throw error(400, "Review note must be 300 characters or fewer.");
  if (decision === "Rejected" && decision_note.trim().length < 8)
    throw error(400, "Provide a rejection reason of at least 8 characters.");
  await db.transaction(async (tx) => {
    const request = (await tx.query(
      "SELECT * FROM profile_change_requests WHERE id=$1 FOR UPDATE",
      [req.params.id],
    )).rows[0];
    if (!request) throw error(404, "Change request not found.");
    if (request.status !== "Pending") throw error(409, "This request has already been reviewed.");
    if (decision === "Approved") {
      const profile = (await tx.query(
        "SELECT * FROM staff_profiles WHERE staff_id=$1 FOR UPDATE",
        [request.staff_id],
      )).rows[0];
      if (!profile || profile.status !== "Active") throw error(409, "The staff profile is no longer active.");
      if (profile.revision !== request.profile_revision || profile[request.field] !== request.from_value)
        throw error(409, "The staff profile changed after this request was submitted. Re-submit against the latest profile.");
      const allowedField = requestFields.includes(request.field) ? request.field : null;
      if (!allowedField) throw error(400, "Invalid requested field.");
      const value = validateRequestedValue(request.field, request.requested_value);
      await tx.query(
        `UPDATE staff_profiles SET ${allowedField}=$2, updated_at=now(), revision=revision+1 WHERE staff_id=$1`,
        [request.staff_id, value],
      );
      await audit(tx, req, request.staff_id, `Request approved #${request.id}`,
        [{ field: request.field, from: request.from_value, to: value }]);
    } else {
      await audit(tx, req, request.staff_id, `Request rejected #${request.id}`,
        [{ field: "request_status", from: "Pending", to: "Rejected" }]);
    }
    await tx.query(
      `UPDATE profile_change_requests
          SET status=$2, reviewer=$3, decision_note=$4, reviewed_at=now()
        WHERE id=$1`,
      [request.id, decision, req.user.username, decision_note.trim()],
    );
  });
  res.json({ ok: true, message: `Request ${decision.toLowerCase()}.` });
});

app.get("/api/audit-logs", allow("Manager", "Admin"), async (req, res) => {
  const { actor = "", date = "" } = req.query;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw error(400, "Invalid date.");
  const rows = (
    await db.query(
      "SELECT * FROM audit_logs WHERE ($1='' OR actor=$1) AND ($2='' OR to_char(happened_at AT TIME ZONE 'UTC','YYYY-MM-DD')=$2) ORDER BY id DESC",
      [actor, date],
    )
  ).rows;
  res.json(
    rows.map((r) => ({
      ...r,
      changes: open(r.changes).map((c) =>
        req.user.role === "Admin" && privateKeys.includes(c.field)
          ? { ...c, from: "Restricted", to: "Restricted" }
          : c,
      ),
    })),
  );
});
const feedbackWorkflows = [
  "Staff directory",
  "Profile correction request",
  "Manager review",
  "Audit history",
];
app.post("/api/feedback", allow("Officer", "Manager"), async (req, res) => {
  const { workflow, rating, comment } = req.body || {};
  if (!feedbackWorkflows.includes(workflow))
    throw error(400, "Choose a valid HR workflow.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    throw error(400, "Rating must be a whole number from 1 to 5.");
  if (typeof comment !== "string" || comment.trim().length < 12 || comment.trim().length > 500)
    throw error(400, "Feedback must contain 12 to 500 characters.");
  const result = await db.query(
    `INSERT INTO workflow_feedback(submitted_by,role,workflow,rating,comment)
     VALUES($1,$2,$3,$4,$5) RETURNING id`,
    [req.user.username, req.user.role, workflow, rating, comment.trim()],
  );
  res.status(201).json({ id: result.rows[0].id, message: "Thank you. Your feedback has been recorded." });
});
app.get("/api/feedback", allow("Manager"), async (req, res) =>
  res.json((await db.query(
    `SELECT id, role, workflow, rating, comment, created_at
       FROM workflow_feedback ORDER BY created_at DESC, id DESC`,
  )).rows),
);
app.get("/api/admin/users", allow("Admin"), async (req, res) =>
  res.json(
    (
      await db.query(
        "SELECT username,role,failed_attempts FROM users ORDER BY username",
      )
    ).rows,
  ),
);
app.post("/api/admin/users", allow("Admin"), async (req, res) => {
  const { username, role, password } = req.body;
  if (
    !/^[a-z][a-z0-9_]{2,31}$/.test(username || "") ||
    !roles.includes(role) ||
    typeof password !== "string" ||
    password.length < 10 ||
    Buffer.byteLength(password) > 72
  )
    throw error(400, "Use a valid username, role and a 10–72 byte password.");
  await db.query(
    "INSERT INTO users(username,role,password_hash) VALUES($1,$2,$3)",
    [username, role, await bcrypt.hash(password, 10)],
  );
  res.status(201).json({ ok: true });
});
app.put("/api/admin/users/:username", allow("Admin"), async (req, res) => {
  const { role } = req.body;
  if (!roles.includes(role) || req.params.username === req.user.username)
    throw error(400, "Choose another account and a valid role.");
  await db.transaction(async (tx) => {
    const result = await tx.query(
      "UPDATE users SET role=$1,failed_attempts=0 WHERE username=$2 RETURNING username",
      [role, req.params.username],
    );
    if (!result.rows.length) throw error(404, "Account not found.");
    await tx.query("DELETE FROM sessions WHERE username=$1", [
      req.params.username,
    ]);
  });
  res.json({ ok: true });
});
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Endpoint not found." }),
);
app.get("/app.js", (req, res) => {
  res.type("application/javascript");
  if (process.env.VERCEL === "1") return res.send(clientBundle);
  return res.sendFile(path.resolve("public/app.js"));
});
app.use(express.static("public"));
app.get("/{*route}", (req, res) =>
  res.sendFile(path.resolve("public/index.html")),
);
app.use((e, req, res, next) => {
  const code = e.code === "23505" ? 409 : e.status || 500;
  if (code === 500) console.error(e.message);
  res
    .status(code)
    .json({
      message:
        e.code === "23505"
          ? "That identifier already exists."
          : code === 500
            ? "Request failed. Please try again."
            : e.message,
    });
});
// Vercel detects the exported Express app and serves it as a function.
export default app;

// Keep the regular listener for local development.
if (process.env.VERCEL !== "1") {
  const server = app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () =>
      console.log(
        "ProfileVault ready at http://" +
          server.address().address +
          ":" +
          server.address().port +
          " | Demo credentials: " +
          folder +
          "/demo-accounts.txt",
      ),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () =>
      server.close(async () => {
        await db.close();
        process.exit(0);
      }),
    );
}
