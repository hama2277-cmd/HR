import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ContactRound,
  History,
  UsersRound,
  LogOut,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowUpRight,
  Search,
  Plus,
  SlidersHorizontal,
  ShieldCheck,
  Eye,
  EyeOff,
  Menu,
  X,
  Building2,
  BriefcaseBusiness,
  Archive,
  Download,
  LockKeyhole,
  SquarePen,
  ClipboardList,
  CheckCircle2,
  Clock3,
  XCircle,
  MessageSquareText,
} from "lucide-react";
const labels = {
  staff_id: "Staff ID",
  name: "Full name",
  department: "Department",
  position: "Position",
  employment_type: "Employment type",
  status: "Status",
  request_status: "Request status",
  email: "Email",
  phone: "Phone",
  contract_start: "Contract start",
  contract_end: "Contract end",
};
const roleName = {
  Officer: "HR Officer",
  Manager: "HR Manager",
  Admin: "System Administrator",
};
const pages = {
  dashboard: ["Overview", LayoutDashboard],
  directory: ["Staff directory", ContactRound],
  audit: ["Audit log", History],
  requests: ["Change requests", ClipboardList],
  feedback: ["Workflow feedback", MessageSquareText],
  accounts: ["User & role management", UsersRound],
};
const allowed = (role, p) =>
  p === "accounts"
    ? role === "Admin"
    : p === "audit"
      ? ["Manager", "Admin"].includes(role)
      : p === "requests" || p === "feedback"
        ? ["Officer", "Manager"].includes(role)
        : !!pages[p];
const initials = (name) =>
  name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");
function Brand() {
  return (
    <div className="brand">
      <span className="brandmark">
        <img src="/qiu-hr-logo.webp" alt="QIU HR logo" />
      </span>
      HR ProfileVault
    </div>
  );
}
let expiryTimer;
async function api(url, method = "GET", data) {
  const res = await fetch("/api/" + url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const value = await res.json();
  if (!res.ok) {
    if (res.status === 401 && !["auth/login", "me"].includes(url))
      window.dispatchEvent(new Event("expired"));
    throw Error(value.message);
  }
  clearTimeout(expiryTimer);
  if (url !== "auth/logout")
    expiryTimer = setTimeout(
      () => window.dispatchEvent(new Event("expired")),
      30 * 60 * 1000,
    );
  return value;
}
function Login({ signIn, msg }) {
  const [visible, setVisible] = useState(false),
    [error, fail] = useState(msg),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      signIn(
        await api(
          "auth/login",
          "POST",
          Object.fromEntries(new FormData(e.target)),
        ),
      );
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section className="loginbox">
        <header>
          <Brand />
          <span className="qiu">QIU</span>
        </header>
        <div className="loginbody">
          <span className="eyebrow">HUMAN RESOURCES</span>
          <h1>Staff workspace</h1>
          <p>Sign in to your QIU HR account.</p>
          <form onSubmit={submit}>
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                required
                autoFocus
                placeholder="Enter your username"
              />
            </label>
            <label>
              Password
              <span className="password">
                <input
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            {error && (
              <div role="alert" className="error">
                {error}
              </div>
            )}
            <button className="primary">
              {" "}
              {busy ? "Signing in…" : "Sign in"} <ArrowRight size={17} />
            </button>
          </form>
        </div>
        <footer>
          <ShieldCheck size={16} /> Qaiwan International University
        </footer>
      </section>
    </main>
  );
}
function DirectoryTable({ rows, open }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Staff member</th>
            <th>Department</th>
            <th>Position</th>
            <th>Employment</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.staff_id} onClick={() => open(r.staff_id)}>
              <td>
                <div className="person">
                  <span
                    className={
                      "avatar tone" + (Number(r.staff_id.slice(-2)) % 4)
                    }
                  >
                    {initials(r.name)}
                  </span>
                  <div>
                    <button
                      className="name"
                      onClick={(e) => {
                        e.stopPropagation();
                        open(r.staff_id);
                      }}
                    >
                      {r.name}
                    </button>
                    <small>{r.staff_id}</small>
                  </div>
                </div>
              </td>
              <td>{r.department}</td>
              <td>{r.position}</td>
              <td>{r.employment_type}</td>
              <td>
                <span className={"pill " + r.status}>{r.status}</span>
              </td>
              <td>
                <ChevronRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty">No staff match these filters.</div>
      )}
    </div>
  );
}
function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <header>
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
function Profile({ initial, role, opts, close, saved }) {
  const [mode, set] = useState(initial.staff_id ? "view" : "edit"),
    [err, fail] = useState(""),
    [busy, wait] = useState(false);
  const keys = [
    "staff_id",
    "name",
    "department",
    "position",
    "employment_type",
    ...(role === "Manager"
      ? ["email", "phone", "contract_start", "contract_end"]
      : []),
  ];
  const choices = {
    department: opts.departments,
    position: opts.positions,
    employment_type: opts.types,
  };
  const isNew = !initial.staff_id;
  async function save(e) {
    e.preventDefault();
    wait(true);
    fail("");
    try {
      if (mode === "archive") {
        await api("profiles/" + initial.staff_id + "/archive", "POST", {
          revision: initial.revision,
        });
        saved("Profile archived.");
        return;
      }
      const data = Object.fromEntries(new FormData(e.target));
      await api(
        "profiles" + (isNew ? "" : "/" + initial.staff_id),
        isNew ? "POST" : "PUT",
        { ...data, revision: initial.revision },
      );
      saved(isNew ? "Profile added." : "Changes saved.");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      title={
        mode === "archive"
          ? "Archive this profile?"
          : mode === "edit"
            ? isNew
              ? "Add staff profile"
              : "Edit staff profile"
            : "Staff profile"
      }
      close={close}
    >
      {mode === "view" ? (
        <>
          <div className="profilehead">
            <span className="avatar big">{initials(initial.name)}</span>
            <div>
              <h2>{initial.name}</h2>
              <small>{initial.staff_id}</small>
            </div>
            <span className={"pill " + initial.status}>{initial.status}</span>
          </div>
          <dl>
            {keys.slice(2).map((k) => (
              <div key={k}>
                <dt>{labels[k]}</dt>
                <dd>{initial[k] || "—"}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            {role === "Manager" && initial.status === "Active" && (
              <button onClick={() => set("archive")}>
                <Archive size={16} />
                Archive
              </button>
            )}
            {role === "Manager" && initial.status === "Active" && (
              <button className="primary" onClick={() => set("edit")}>
                <SquarePen size={16} />
                Edit profile
              </button>
            )}
          </div>
        </>
      ) : (
        <form onSubmit={save}>
          {mode === "archive" ? (
            <p>
              {initial.name} will move to the archived directory. Their profile
              and change history will be retained.
            </p>
          ) : (
            <div className="formgrid">
              {keys.map((k) => (
                <label key={k}>
                  {labels[k]}
                  {choices[k] ? (
                    <select name={k} required defaultValue={initial[k] || ""}>
                      <option value="">Select…</option>
                      {choices[k].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      name={k}
                      required={["staff_id", "name"].includes(k)}
                      maxLength={150}
                      readOnly={k === "staff_id" && !isNew}
                      pattern={
                        k === "staff_id" ? "QIU-STF-[0-9]{3,8}" : undefined
                      }
                      placeholder={k === "staff_id" ? "QIU-STF-051" : undefined}
                      type={
                        k.startsWith("contract")
                          ? "date"
                          : k === "email"
                            ? "email"
                            : "text"
                      }
                      defaultValue={initial[k] || ""}
                    />
                  )}
                </label>
              ))}
            </div>
          )}
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              onClick={() => (isNew ? close() : set("view"))}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {mode === "archive" ? "Archive profile" : "Save profile"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
function Audit() {
  const [rows, set] = useState([]),
    [actor, A] = useState(""),
    [date, D] = useState(""),
    [err, E] = useState("");
  useEffect(() => {
    let live = true;
    api("audit-logs?" + new URLSearchParams({ actor, date }))
      .then((r) => live && set(r))
      .catch((e) => live && E(e.message));
    return () => {
      live = false;
    };
  }, [actor, date]);
  return (
    <section className="card">
      <div className="filters">
        <label>
          Username
          <input
            value={actor}
            placeholder="Exact username"
            onChange={(e) => A(e.target.value)}
          />
        </label>
        <label>
          Date (UTC)
          <input type="date" value={date} onChange={(e) => D(e.target.value)} />
        </label>
      </div>
      {err && <p role="alert">{err}</p>}
      {rows.map((r) => (
        <details key={r.id}>
          <summary>
            <b>
              {r.action} · {r.staff_id}
            </b>{" "}
            · {r.actor}
            <small>{new Date(r.happened_at).toLocaleString()}</small>
          </summary>
          {r.changes.map((c) => (
            <p key={c.field}>
              <b>{labels[c.field] || c.field}</b>　{c.from || "—"} →{" "}
              {c.to || "—"}
            </p>
          ))}
        </details>
      ))}
      {!rows.length && (
        <div className="empty">
          <History />
          <p>No changes match this view.</p>
        </div>
      )}
    </section>
  );
}
function ChangeRequests({ user, profiles, opts, onChanged }) {
  const [rows, setRows] = useState([]),
    [summary, setSummary] = useState({ Pending: 0, Approved: 0, Rejected: 0 }),
    [field, setField] = useState("department"),
    [requestedValue, setRequestedValue] = useState(""),
    [staffId, setStaffId] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [note, setNote] = useState(""),
    [search, setSearch] = useState(""),
    [statusFilter, setStatusFilter] = useState(""),
    [fieldFilter, setFieldFilter] = useState("");
  const isManager = user.role === "Manager";
  const values = {
    department: opts.departments,
    position: opts.positions,
    employment_type: opts.types,
  };
  async function load() {
    const params = new URLSearchParams({
      q: search.trim(),
      status: statusFilter,
      field: fieldFilter,
    });
    const [data, counts] = await Promise.all([
      api("change-requests?" + params),
      api("change-requests/summary"),
    ]);
    setRows(data);
    setSummary(counts);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, [search, statusFilter, fieldFilter]);
  useEffect(() => {
    if (!staffId && profiles.length) setStaffId(profiles[0].staff_id);
  }, [profiles, staffId]);
  useEffect(() => setRequestedValue(values[field]?.[0] || ""), [field, opts]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setNote("");
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      await api("change-requests", "POST", data);
      form.reset();
      setField("department");
      setRequestedValue(opts.departments[0] || "");
      setNote("Your correction request was submitted to the HR Manager.");
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function review(id, decision) {
    const decision_note = window.prompt(
      decision === "Approved"
        ? "Optional approval note:"
        : "Required rejection reason (at least 8 characters):",
      "",
    );
    if (decision_note === null) return;
    if (decision === "Rejected" && decision_note.trim().length < 8) {
      setErr("A rejection reason must contain at least 8 characters.");
      return;
    }
    setErr("");
    setNote("");
    try {
      const result = await api(`change-requests/${id}/review`, "POST", {
        decision,
        decision_note,
      });
      setNote(result.message);
      await load();
      if (decision === "Approved") onChanged?.();
    } catch (e) {
      setErr(e.message);
    }
  }
  return (
    <div className="request-layout">
      {!isManager && (
        <section className="card requestform-card">
          <div className="cardhead">
            <div>
              <span className="eyebrow">STAFF RECORD WORKFLOW</span>
              <h2>Submit a correction request</h2>
            </div>
            <ClipboardList size={20} />
          </div>
          <form className="requestform" onSubmit={submit}>
            <label>
              Staff profile
              <select name="staff_id" value={staffId} onChange={(e) => setStaffId(e.target.value)} required>
                {profiles.map((p) => <option key={p.staff_id} value={p.staff_id}>{p.staff_id} · {p.name}</option>)}
              </select>
            </label>
            <label>
              Field to correct
              <select name="field" value={field} onChange={(e) => setField(e.target.value)}>
                <option value="name">Full name</option>
                <option value="department">Department</option>
                <option value="position">Position</option>
                <option value="employment_type">Employment type</option>
              </select>
            </label>
            <label>
              Requested value
              {values[field] ? (
                <select name="requested_value" value={requestedValue} onChange={(e) => setRequestedValue(e.target.value)} required>
                  {values[field].map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              ) : (
                <input name="requested_value" value={requestedValue} onChange={(e) => setRequestedValue(e.target.value)} minLength="2" maxLength="120" required placeholder="Enter the correct full name" />
              )}
            </label>
            <label>
              Reason / supporting context
              <textarea name="reason" minLength="12" maxLength="500" rows="3" required placeholder="Explain why this profile correction is needed (12-500 characters)." />
            </label>
            <p className="helper">Requests are linked to a staff record and remain pending until an HR Manager reviews them. Do not enter sensitive personal details here.</p>
            {err && <p className="error" role="alert">{err}</p>}
            <button className="primary" disabled={busy || !profiles.length}>
              <ArrowRight size={16} /> {busy ? "Submitting…" : "Submit for review"}
            </button>
          </form>
        </section>
      )}
      <section className="card requestlist-card">
        <div className="cardhead">
          <div>
            <span className="eyebrow">{isManager ? "MANAGER ACTION" : "YOUR SUBMISSIONS"}</span>
            <h2>{isManager ? "Review queue" : "Request history"}</h2>
          </div>
          <span className="request-count"><Clock3 size={15} /> {summary.Pending} pending</span>
        </div>
        {note && <p className="notice request-notice" role="status">{note}</p>}
        {err && <p className="error request-notice" role="alert">{err}</p>}
        <div className="request-stats">
          {[["Pending", summary.Pending], ["Approved", summary.Approved], ["Rejected", summary.Rejected]].map(([label, count]) => (
            <div className="request-stat" key={label}>
              <span>{label}</span><b>{count}</b>
            </div>
          ))}
        </div>
        <div className="request-filters">
          <label>
            Search requests
            <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength="100" placeholder="Staff name, ID, requester or value" />
          </label>
          <label>
            Status
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </label>
          <label>
            Field
            <select value={fieldFilter} onChange={(e) => setFieldFilter(e.target.value)}>
              <option value="">All fields</option>
              <option value="name">Full name</option>
              <option value="department">Department</option>
              <option value="position">Position</option>
              <option value="employment_type">Employment type</option>
            </select>
          </label>
        </div>
        {rows.map((r) => (
          <article className="requestcard" key={r.id}>
            <div className="request-topline">
              <div>
                <b>Request #{r.id} · {r.staff_name}</b>
                <small>{r.staff_id} · Submitted by {r.requester} · {new Date(r.created_at).toLocaleString()}</small>
              </div>
              <span className={`request-status ${r.status.toLowerCase()}`}>{r.status}</span>
            </div>
            <div className="request-change">
              <span>{labels[r.field] || r.field}</span>
              <b>{r.from_value || "—"}</b>
              <ArrowRight size={15} />
              <b>{r.requested_value}</b>
            </div>
            <p className="request-reason"><b>Reason:</b> {r.reason}</p>
            {r.status !== "Pending" && (
              <p className="request-review-note"><b>Reviewed by {r.reviewer}:</b> {r.decision_note || "No review note provided."}</p>
            )}
            {isManager && r.status === "Pending" && (
              <div className="actions request-actions">
                <button onClick={() => review(r.id, "Rejected")}><XCircle size={15} /> Reject</button>
                <button className="primary" onClick={() => review(r.id, "Approved")}><CheckCircle2 size={15} /> Approve & update profile</button>
              </div>
            )}
          </article>
        ))}
        {!rows.length && <div className="empty"><ClipboardList /><p>No requests match these filters.</p></div>}
      </section>
    </div>
  );
}

function WorkflowFeedback({ user }) {
  const [workflow, setWorkflow] = useState("Profile correction request"),
    [rating, setRating] = useState("4"),
    [comment, setComment] = useState(""),
    [rows, setRows] = useState([]),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [note, setNote] = useState("");
  const isManager = user.role === "Manager";
  async function load() {
    if (isManager) setRows(await api("feedback"));
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setNote("");
    try {
      const result = await api("feedback", "POST", {
        workflow,
        rating: Number(rating),
        comment,
      });
      setComment("");
      setNote(result.message);
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="feedback-layout">
      <section className="card feedback-form-card">
        <div className="cardhead">
          <div>
            <span className="eyebrow">TARGETED USER VALIDATION</span>
            <h2>Share workflow feedback</h2>
          </div>
          <MessageSquareText size={20} />
        </div>
        <form className="feedback-form" onSubmit={submit}>
          <p className="helper">Tell the team about a task you completed in the HR workspace. Your account role is recorded to help interpret feedback; personal names and contact details are not requested. Do not include private staff information.</p>
          <label>
            Workflow reviewed
            <select value={workflow} onChange={(e) => setWorkflow(e.target.value)}>
              <option>Staff directory</option>
              <option>Profile correction request</option>
              <option>Manager review</option>
              <option>Audit history</option>
            </select>
          </label>
          <label>
            Usability rating
            <select value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="5">5 — Very easy</option>
              <option value="4">4 — Easy</option>
              <option value="3">3 — Acceptable</option>
              <option value="2">2 — Difficult</option>
              <option value="1">1 — Very difficult</option>
            </select>
          </label>
          <label>
            Comment / improvement suggestion
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} minLength="12" maxLength="500" rows="4" required placeholder="Describe what worked, what was confusing, and what should improve (12-500 characters)." />
          </label>
          <p className="helper">The feedback record stores your application role and the workflow reviewed. It does not request your real name, phone number or email address.</p>
          {err && <p className="error" role="alert">{err}</p>}
          {note && <p className="notice" role="status">{note}</p>}
          <button className="primary" disabled={busy || comment.trim().length < 12}>
            {busy ? "Submitting…" : "Submit feedback"} <ArrowRight size={16} />
          </button>
        </form>
      </section>
      {isManager && (
        <section className="card feedback-review-card">
          <div className="cardhead">
            <div>
              <span className="eyebrow">TEAM REVIEW</span>
              <h2>Submitted feedback</h2>
            </div>
            <span className="request-count">{rows.length} entries</span>
          </div>
          {rows.map((r) => (
            <article className="feedback-item" key={r.id}>
              <div className="feedback-item-top">
                <b>{r.workflow}</b>
                <span>{r.rating}/5 · {r.role}</span>
              </div>
              <p>{r.comment}</p>
              <small>{new Date(r.created_at).toLocaleString()}</small>
            </article>
          ))}
          {!rows.length && <div className="empty"><MessageSquareText /><p>No feedback has been submitted yet.</p></div>}
        </section>
      )}
    </div>
  );
}

function Accounts({ user, opts }) {
  const [rows, set] = useState([]),
    [edit, E] = useState(null),
    [err, F] = useState(""),
    [note, N] = useState("");
  const load = () => api("admin/users").then(set);
  useEffect(() => {
    load().catch((e) => F(e.message));
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      await api(
        "admin/users" + (edit.username ? "/" + edit.username : ""),
        edit.username ? "PUT" : "POST",
        data,
      );
      await load();
      E(null);
      N("Account saved.");
    } catch (e) {
      F(e.message);
    }
  }
  return (
    <section className="card">
      <div className="cardhead">
        <h2>Workspace accounts</h2>
        <button
          onClick={() => {
            E({});
            F("");
          }}
        >
          <Plus size={16} />
          Add account
        </button>
      </div>
      {note && <p role="status">{note}</p>}
      {err && !edit && <p role="alert">{err}</p>}
      {rows.map((r) => (
        <div className="account" key={r.username}>
          <div>
            <b>{r.username}</b>
            <small>
              {roleName[r.role]} ·{" "}
              {r.failed_attempts >= 5 ? "Locked" : "Enabled"}
            </small>
          </div>
          {user.username !== r.username && (
            <button
              onClick={() => {
                E(r);
                F("");
              }}
            >
              Manage
            </button>
          )}
        </div>
      ))}
      {edit && (
        <Dialog
          title={edit.username ? "Manage account" : "Add account"}
          close={() => E(null)}
        >
          <form onSubmit={submit}>
            <label>
              Username
              <input
                name="username"
                defaultValue={edit.username}
                required
                readOnly={!!edit.username}
              />
            </label>
            <label>
              Role
              <select name="role" defaultValue={edit.role}>
                {opts.roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            {!edit.username && (
              <label>
                Password (12+ characters)
                <input
                  type="password"
                  name="password"
                  minLength="12"
                  required
                />
              </label>
            )}
            {edit.username && (
              <p>Saving unlocks this account and ends its current sessions.</p>
            )}
            {err && (
              <p className="error" role="alert">
                {err}
              </p>
            )}
            <button className="primary">Save account</button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
const defaultFilter = {
  q: "",
  department: "",
  position: "",
  employment_type: "",
  status: "Active",
};
function Workspace({ user, logout }) {
  const getPage = () => location.pathname.slice(1) || "dashboard";
  const [page, P] = useState(getPage),
    [rows, R] = useState([]),
    [all, A] = useState([]),
    [opts, O] = useState({
      departments: [],
      positions: [],
      types: [],
      roles: [],
    }),
    [filter, F] = useState(defaultFilter),
    [expanded, S] = useState(false),
    [modal, M] = useState(null),
    [note, N] = useState(""),
    [err, E] = useState(""),
    [mobile, B] = useState(false),
    [rev, V] = useState(0),
    [num, Q] = useState(1);
  function go(p) {
    history.pushState({}, "", "/" + p);
    P(p);
    B(false);
    E("");
    N("");
  }
  useEffect(() => {
    const h = () => P(getPage());
    window.addEventListener("popstate", h);
    return () => window.removeEventListener("popstate", h);
  }, []);
  useEffect(() => {
    Promise.all([api("profiles"), api("options")])
      .then(([r, o]) => {
        A(r);
        O(o);
      })
      .catch((e) => E(e.message));
  }, [rev]);
  useEffect(() => {
    let live = true;
    Q(1);
    api("profiles?" + new URLSearchParams(filter))
      .then((r) => live && R(r))
      .catch((e) => live && E(e.message));
    return () => {
      live = false;
    };
  }, [filter, rev]);
  async function open(id) {
    try {
      M(await api("profiles/" + id));
    } catch (e) {
      E(e.message);
    }
  }
  const nav = (p) => {
    const [label, Icon] = pages[p];
    return (
      <button
        key={p}
        className={"nav " + (page === p ? "selected" : "")}
        onClick={() => go(p)}
      >
        <Icon size={18} />
        {label}
      </button>
    );
  };
  const date = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="shell">
      <aside className={mobile ? "shown" : ""}>
        <Brand />
        <div className="unit">
          <span>QIU</span>
          <div>
            Qaiwan International<small>University</small>
          </div>
        </div>
        <div className="navlabel">WORKSPACE</div>
        {["dashboard", "directory", "audit", "requests", "accounts"]
          .filter((p) => allowed(user.role, p))
          .map(nav)}
        <div className="asidefoot">
          <ShieldCheck size={15} /> Synthetic data workspace
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button
            className="mobile icon"
            aria-label="Toggle navigation"
            onClick={() => B(!mobile)}
          >
            <Menu />
          </button>
          <span className="crumb">
            Workspace <ChevronRight size={14} />{" "}
            <b>{pages[page]?.[0] || "Page"}</b>
          </span>
          <div className="identity">
            <span className="avatar user">{user.role.slice(0, 1)}</span>
            <div>
              <b>{user.username}</b>
              <small>{roleName[user.role]}</small>
            </div>
            <button
              className="icon"
              aria-label="Log out"
              title="Log out"
              onClick={() =>
                api("auth/logout", "POST", {})
                  .then(logout)
                  .catch((e) => E(e.message))
              }
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <main className="content">
          <div className="heading">
            <div>
              <span className="eyebrow">
                {page === "dashboard" ? date : "HUMAN RESOURCES"}
              </span>
              <h1>
                {page === "dashboard"
                  ? "Workspace overview"
                  : pages[page]?.[0] || "Page unavailable"}
              </h1>
            </div>
            {["dashboard", "directory"].includes(page) &&
              user.role !== "Admin" && (
                <button className="primary" onClick={() => M({})}>
                  <Plus size={17} />
                  Add profile
                </button>
              )}
          </div>
          {note && (
            <div className="notice" role="status">
              {note}
              <button
                className="icon"
                aria-label="Dismiss"
                onClick={() => N("")}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          {!allowed(user.role, page) ? (
            <div className="card empty">
              <LockKeyhole />
              <p>You do not have access to this page.</p>
              <button onClick={() => go("dashboard")}>Back to overview</button>
            </div>
          ) : page === "audit" ? (
            <Audit />
          ) : page === "accounts" ? (
            <Accounts user={user} opts={opts} />
          ) : page === "feedback" ? (
            <WorkflowFeedback user={user} />
          ) : page === "requests" ? (
            <ChangeRequests
              user={user}
              profiles={all}
              opts={opts}
              onChanged={() => V(rev + 1)}
            />
          ) : page === "dashboard" ? (
            <>
              <div className="stats">
                {[
                  [UsersRound, "Active staff", all.length],
                  [Building2, "Departments", opts.departments.length],
                  [
                    BriefcaseBusiness,
                    "Full-time staff",
                    all.filter((r) => r.employment_type === "Full-Time").length,
                  ],
                ].map(([Icon, label, value], i) => (
                  <div className={"stat s" + i} key={label}>
                    <div className="statlabel">
                      {label}
                      <Icon size={20} />
                    </div>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <section className="card">
                <div className="cardhead">
                  <div>
                    <span className="eyebrow">PEOPLE</span>
                    <h2>Staff directory</h2>
                  </div>
                  <button onClick={() => go("directory")}>
                    View directory <ArrowUpRight size={15} />
                  </button>
                </div>
                <DirectoryTable rows={all.slice(0, 6)} open={open} />
              </section>
              <section className="card">
                <div className="cardhead">
                  <h2>Departments</h2>
                  <Building2 size={19} />
                </div>
                <div className="depgrid">
                  {opts.departments.map((d, i) => (
                    <button
                      key={d}
                      onClick={() => {
                        F({ ...defaultFilter, department: d });
                        S(true);
                        go("directory");
                      }}
                    >
                      <span className={"depticon tone" + i}>
                        <Building2 size={18} />
                      </span>
                      <b>{d}</b>
                      <small>
                        {all.filter((r) => r.department === d).length} staff
                      </small>
                    </button>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <section className="card">
              <div className="tools">
                <div className="search">
                  <Search size={18} />
                  <input
                    aria-label="Search staff"
                    placeholder="Search by name or staff ID"
                    value={filter.q}
                    onChange={(e) => F({ ...filter, q: e.target.value })}
                  />
                </div>
                <button aria-expanded={expanded} onClick={() => S(!expanded)}>
                  <SlidersHorizontal size={16} />
                  Filters
                </button>
                {user.role === "Manager" && (
                  <a
                    className="button"
                    href={"/api/export?" + new URLSearchParams(filter)}
                    download
                  >
                    <Download size={16} />
                    CSV
                  </a>
                )}
              </div>
              {expanded && (
                <div className="filters">
                  {[
                    ["department", opts.departments],
                    ["position", opts.positions],
                    ["employment_type", opts.types],
                    ["status", ["Active", "Archived"]],
                  ].map(([k, v]) => (
                    <label key={k}>
                      {labels[k]}
                      <select
                        value={filter[k]}
                        onChange={(e) => F({ ...filter, [k]: e.target.value })}
                      >
                        {k !== "status" && <option value="">All</option>}
                        {v.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <button onClick={() => F(defaultFilter)}>Reset</button>
                </div>
              )}
              <DirectoryTable
                rows={rows.slice((num - 1) * 10, num * 10)}
                open={open}
              />
              <div className="pager">
                <span>{rows.length} matching profiles</span>
                <button
                  aria-label="Previous page"
                  disabled={num <= 1}
                  onClick={() => Q(num - 1)}
                >
                  <ChevronLeft size={16} />
                </button>{" "}
                {num} / {Math.max(1, Math.ceil(rows.length / 10))}{" "}
                <button
                  aria-label="Next page"
                  disabled={num * 10 >= rows.length}
                  onClick={() => Q(num + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
      {modal && (
        <Profile
          initial={modal}
          role={user.role}
          opts={opts}
          close={() => M(null)}
          saved={(s) => {
            M(null);
            N(s);
            V(rev + 1);
          }}
        />
      )}
    </div>
  );
}
function App() {
  const [user, U] = useState(undefined),
    [message, M] = useState("");
  function end(msg = "") {
    history.replaceState({}, "", "/login");
    M(msg);
    U(null);
  }
  useEffect(() => {
    api("me")
      .then((u) => {
        if (["/", "/login"].includes(location.pathname))
          history.replaceState({}, "", "/dashboard");
        U(u);
      })
      .catch(() => end());
    const expire = () => end("Your session expired. Sign in again.");
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  if (user === undefined)
    return <div className="empty">Opening workspace…</div>;
  return user ? (
    <Workspace user={user} logout={() => end()} />
  ) : (
    <Login
      msg={message}
      signIn={(u) => {
        history.replaceState({}, "", "/dashboard");
        U(u);
      }}
    />
  );
}
createRoot(document.getElementById("root")).render(<App />);
