-- Initial Supabase schema for HR-ProfileVault.
-- Applied to project blnctnzjpofzksczlrtf (HR-ProfileVault).
CREATE TABLE IF NOT EXISTS roles (name text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS departments (name text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS positions (name text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS users (
 username text PRIMARY KEY, role text NOT NULL REFERENCES roles(name), password_hash text NOT NULL,
 failed_attempts int NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
 token text PRIMARY KEY, username text NOT NULL REFERENCES users, touched timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS staff_profiles (
 staff_id text PRIMARY KEY, name text NOT NULL, department text NOT NULL REFERENCES departments,
 position text NOT NULL REFERENCES positions, employment_type text NOT NULL CHECK(employment_type IN ('Full-Time','Part-Time','Visiting')),
 status text NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Archived')), private_fields text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(), revision integer NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id bigserial PRIMARY KEY, actor text NOT NULL REFERENCES users, staff_id text NOT NULL REFERENCES staff_profiles,
 action text NOT NULL, changes text NOT NULL, happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS profile_change_requests (
 id bigserial PRIMARY KEY,
 staff_id text NOT NULL REFERENCES staff_profiles(staff_id),
 requester text NOT NULL REFERENCES users(username),
 reviewer text REFERENCES users(username),
 field text NOT NULL CHECK(field IN ('name','department','position','employment_type')),
 from_value text NOT NULL,
 requested_value text NOT NULL,
 reason text NOT NULL,
 status text NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Approved','Rejected')),
 decision_note text NOT NULL DEFAULT '',
 profile_revision integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS profile_change_requests_status_created_idx
 ON profile_change_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS profile_change_requests_requester_created_idx
 ON profile_change_requests(requester, created_at DESC);
CREATE TABLE IF NOT EXISTS workflow_feedback (
 id bigserial PRIMARY KEY,
 submitted_by text NOT NULL REFERENCES users(username),
 role text NOT NULL REFERENCES roles(name),
 workflow text NOT NULL CHECK(workflow IN ('Staff directory','Profile correction request','Manager review','Audit history')),
 rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
 comment text NOT NULL CHECK(char_length(trim(comment)) BETWEEN 12 AND 500),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS workflow_feedback_created_idx
 ON workflow_feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS workflow_feedback_workflow_idx
 ON workflow_feedback(workflow, created_at DESC);
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_feedback ENABLE ROW LEVEL SECURITY;
