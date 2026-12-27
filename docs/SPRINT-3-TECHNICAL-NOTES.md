# Sprint 3 Technical Notes

## Files changed

- `src/server.js` — request filtering, status summaries, rejection reason validation, rejection audit events and workflow feedback endpoints.
- `src/schema.sql` — `workflow_feedback` table and indexes.
- `src/app.jsx` — request search/filter/summary UI and the role-aware Workflow Feedback page.
- `public/styles.css` — responsive styling for the new controls and feedback screen.
- `test/workflow.test.js` — API regression and integration cases for the new behaviour.

## New API routes

| Method / route | Access | Purpose |
|---|---|---|
| `GET /api/change-requests?status=&field=&q=` | Officer / Manager | Search and filter requests. Officer results are restricted to the signed-in Officer. `q` is limited to 100 characters. |
| `GET /api/change-requests/summary` | Officer / Manager | Return Pending / Approved / Rejected counts using the same role scope. |
| `POST /api/feedback` | Officer / Manager | Store a workflow, 1–5 rating and 12–500 character comment. Role and submitter are taken from the authenticated session. |
| `GET /api/feedback` | Manager | Return feedback records without the submitter username. |

Existing routes are retained for correction submission, Manager decision, profile access and audit history.

## Validation / security decisions

- Allowed status and field values are enumerated by the server.
- Search is parameterized SQL; input length is limited.
- Officer request lists and status totals are requester-scoped.
- Only Managers can decide correction requests or read all feedback records.
- Rejection notes must contain at least 8 characters and at most 300 characters.
- Feedback workflow is allow-listed; rating must be an integer from 1 to 5; comment length must be 12–500 characters.
- Feedback role comes from `req.user.role`; a role supplied in the request body is ignored.
- Feedback review output does not expose `submitted_by`.
- The existing request transaction still checks profile revision before approval; the profile write and audit event occur in one transaction.

## Database impact

`workflow_feedback` is added using `CREATE TABLE IF NOT EXISTS` so a local database is initialized with the table on next application start. It stores a server-derived submitter username for internal traceability, the role at submission time, workflow, rating, comment and timestamp. The UI does not display the submitter username to Managers.

No existing staff-profile columns or Sprint 2 tables are removed or renamed.
