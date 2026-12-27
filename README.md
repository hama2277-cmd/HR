# HR-ProfileVault

A runnable staff profile workspace for the Qaiwan International University HR Department, Group G-05. All 50 starting profiles and all three demo accounts are fictional.

## Run on your laptop

Install Node.js 22.9 or newer. Extract the ZIP, open a terminal in the folder containing package.json, then run:

```sh
npm ci
npm start
```

Open **http://localhost:3000**. Open **data/demo-accounts.txt** locally and use the password beside **officer_demo**, **manager_demo**, or **admin_demo**. Each installation gets different passwords. Keep this file, the data folder, and .env out of Git and screenshots. Stop the server with Ctrl+C. Running npm start again keeps your records. npm ci requires internet access.

## Sprint 2 demonstration workflow

1. Sign in as `officer_demo` using the generated local credentials. Open **Change requests**, select a synthetic active staff profile, select a field and requested value, enter a reason of at least 12 characters, and submit.
2. Sign out and sign in as `manager_demo`. Open **Change requests**, inspect the submitted information and approve or reject the request.
3. For an approval, open the staff directory and confirm the value changed. Open **Audit log** and show the audit entry containing the previous and new values. For a rejection, show that the profile remained unchanged and the request status is Rejected.
4. Demonstrate the existing directory search, filters, profile maintenance, archive/export permissions and user/role management as time allows.

All seeded profiles and demo accounts are fictional. Use only dummy/anonymized data during the demonstration.

## Role decisions

| Function | Officer | Manager | Admin |
| --- | --- | --- | --- |
| Read and search general profile data | Yes | Yes | Yes |
| Create new general profiles | Yes | Yes | No |
| Edit existing general profiles | No | Yes | No |
| See/edit contact and contract fields | No | Yes | No |
| Archive and export filtered directory | No | Yes | No |
| Review audit log | No | Yes | Yes, private values redacted |
| Submit workflow feedback | Yes | Yes | No |
| Review collected workflow feedback | No | Yes | No |
| Create accounts, change another user's role, unlock | No | No | Yes |
| Submit staff correction requests | Yes | No | No |
| Review and decide correction requests | No | Yes | No |
| Backup / restore | — | — | Database operator on host |

Existing-profile edits are Manager-only so Officers use the new correction-request workflow instead of bypassing review. Managers maintain restricted fields. The CSV contains directory columns only. Archiving preserves the profile. Audit entries and profile writes share a database transaction. Concurrent edits use revision checks. The five-attempt lockout and rolling 30-minute server timeout apply to each role.

## Project structure and configuration

- src/app.jsx and public/styles.css implement the React login, navigation, dashboard, directory, dialogs, change-request workflow, audit log and account controls.
- src/server.js implements the Express API, sessions, role checks, validation, filters, CSV and the local frontend build.
- Sprint 2 adds a staff correction-request workflow: Officers submit a reasoned request linked to a synthetic staff profile; Managers approve or reject it. Approved changes update the staff record and audit history transactionally. Stale requests are blocked using profile revision checks.
- Sprint 3 adds request search/status/field filters, role-scoped request totals, required rejection reasons, audit events for rejected requests and a Workflow Feedback page for targeted Officer/Manager feedback. See `docs/SPRINT-3-TECHNICAL-NOTES.md`.
- docs/ contains Sprint 2 and Sprint 3 reports, backlogs, test logs, feedback and contribution templates. Complete actual stakeholder feedback, group contributions, screenshots and local test results before submission.
- src/schema.sql and src/database.js define the relational tables, synthetic seed, password hashes (bcrypt, cost 10), and encrypted private fields and audit changes (AES-256-GCM).
- scripts/storage.js handles local database snapshots. test/workflow.test.js exercises the API using a new temporary database.
- By default, the server runs PostgreSQL locally through PGlite, a persistent single-process embedded build. This lets each teammate run the demo without installing a database server. The schema and seed are initialized on first launch.
- For a shared PostgreSQL server, create an empty database owned by your application user, copy .env.example to .env, and set DATABASE_URL and VAULT_KEY. Generate a key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Keep this same key after restarts. Use HTTPS and COOKIE_SECURE=true if hosting. The ZIP is configured for local use.

## Backup and restore

For the embedded database, stop the app and run `npm run backup`. It prints the snapshot directory. A running server holds a lock to prevent inconsistent copies. Keep a separate secure copy of data/vault.key (or VAULT_KEY if supplied) and keep the demo credentials separately. To test a restore without overwriting the current data:

```sh
npm run restore -- backups/YOUR-SNAPSHOT restored-data
```

Set VAULT_DIR=./restored-data in .env, start the server and sign in using the original credentials. Restoring requires the original key. The destination must be new. For regular backups, run the backup command during a scheduled maintenance window. For an external PostgreSQL instance, use the PostgreSQL client tools and a separate copy of VAULT_KEY:

```sh
pg_dump -Fc -d OLD_DATABASE_URL -f vault.dump
pg_restore --exit-on-error --single-transaction -d NEW_EMPTY_DATABASE_URL vault.dump
```

## Sprint 2 correction-request workflow

1. Sign in as `officer_demo` and open **Change requests**.
2. Select an active fictional staff profile, choose a field, enter the corrected value and a reason (12–500 characters), then submit.
3. Sign in as `manager_demo`, open **Change requests**, and approve or reject the request.
4. For an approval, verify the changed field in the staff directory and the corresponding entry in **Audit log**. A request cannot be approved if the profile changed after submission.

Only Officers can submit requests and only Managers can review them. The new workflow deliberately excludes private contact and contract fields. All demo records are fictional.

## Verification and course handoff

Run `npm ci` and then `npm test` from the project root on the submission machine. The test suite includes the Sprint 2 correction-request workflow as well as authentication, access control, privacy, profile validation, search, edits, stale-write rejection, archiving, audit, export, lockout, logout and backup/restore checks. Then run `npm start` and reproduce the complete Officer-to-Manager workflow in a browser.

The Sprint 2 and Sprint 3 reports and evidence templates are in `docs/`. The Sprint 3 test file has been extended, but package installation did not complete in the editing environment. Run `npm ci`, `npm test` and the browser workflow locally before recording any test as passing. Capture genuine screenshots from the running app and complete stakeholder feedback, scope decisions and individual contribution sections with actual group evidence. Do not submit placeholders as completed evidence.


## Deploying to Vercel with Supabase

The project has a Vercel Express entry point at `src/index.js` and a frontend build script at `scripts/build.js`.

The dedicated Supabase project uses PostgreSQL. Its migration is stored at `supabase/migrations/20261227000100_hr_profilevault_initial_schema.sql`. Apply it before connecting the application. Application tables have Row Level Security enabled and direct Data API access revoked; the Express server connects using a private server-side Postgres connection.

In Vercel Project Settings → Environment Variables, configure:
- `DATABASE_URL`: paste the Supabase **Transaction pooler** URI (port 6543) from the Supabase Connect dialog. Use the pooler's displayed host and username, and replace the password placeholder with the database password. Add `sslmode=require`. Store as Sensitive.
- `VAULT_KEY`: fixed base64-encoded 32-byte key (already provisioned as a Vercel secret for the team demo). Do not rotate it after encrypted values exist.
- `INITIAL_OFFICER_PASSWORD`, `INITIAL_MANAGER_PASSWORD`, `INITIAL_ADMIN_PASSWORD`: separate 10–72 byte initial demo passwords (stored as Vercel Sensitive environment variables).
- `SKIP_SCHEMA_INIT=true`: set only after applying the Supabase migration above; the migration creates the production schema.
- `COOKIE_SECURE=true`, `PGPOOL_MAX=1`.

Redeploy after changing environment variables. The default Vercel filesystem is not durable, so do not use embedded PGlite storage for shared or production use. The current deployment can serve the app, but it is not backed by persistent Supabase data until `DATABASE_URL` is set. Use synthetic records only until that connection is active and verified.

The Vercel project currently uses team authentication protection on its default domains. Users must be authorized through the Vercel team unless that protection is deliberately changed.
