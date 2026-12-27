# HR-ProfileVault — QIU HR Management

Sprint 3 source for the QIU HR ProfileVault application.

## Source layout

The full Sprint 3 source tree, QIU logo, test suite, and Sprint 2/Sprint 3 documentation are stored in `.source/HR-ProfileVault-Iteration-3.tar.gz.b64.partNN`. The Vercel install script reconstructs and extracts the original archive before dependency installation and build. This keeps the repository free of generated local databases, node_modules, passwords, and .env files.

## Local development

Decode and extract the source archive, then:

```bash
tar -xzf HR-ProfileVault-Iteration-3.tar.gz --strip-components=1
npm ci
npm test
npm run build
npm start
```

## Supabase / Vercel

Vercel's server-side Express function connects to Supabase Postgres. Configure the following as Vercel environment variables (never commit values):

- `DATABASE_URL`: Supabase transaction pooler URI, port 6543, with `sslmode=require`.
- `VAULT_KEY`: base64-encoded 32 random bytes; keep it fixed once records are encrypted.
- `COOKIE_SECURE=true`
- `SKIP_SCHEMA_INIT=true` (apply the included Supabase migration first).
- `VAULT_DIR=/tmp/hr-profilevault`
- `INITIAL_OFFICER_PASSWORD`, `INITIAL_MANAGER_PASSWORD`, `INITIAL_ADMIN_PASSWORD`: different 12–72 byte passwords for first-time seeding.

The dedicated Supabase project has its schema migration applied and RLS enabled on every application table. The application uses a private server-side PostgreSQL connection; it does not expose HR tables to the browser.

## Safety

Only fictional/anonymized demo records are included. Do not add private university data without approval. Never commit database passwords, encryption keys, generated account credentials, .env files, backups, or local databases.

The `docs/` directory in the archive contains Sprint 2 and Sprint 3 reports, backlog, technical notes, tests, stakeholder feedback templates and group contribution templates. Complete genuine stakeholder feedback, team records, screenshots and actual test results before assessment submission.
