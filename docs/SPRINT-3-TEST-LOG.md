# Sprint 3 Test Log — HR-ProfileVault

**Execution status at package creation:** Test cases have been added to `test/workflow.test.js`. Runtime execution is pending: the `npm ci` command did not finish in the editing environment. Do not mark these tests as passed until they are run on a machine with dependencies installed.

| Test ID | Scenario | Expected result | Code coverage | Actual result / evidence |
|---|---|---|---|---|
| S3-01 | Manager filters by status, field and staff ID | Only matching request records return | Automated test added | Pending local execution |
| S3-02 | Invalid status filter | HTTP 400 | Automated test added | Pending local execution |
| S3-03 | Officer summary | Only that Officer's totals return | Automated test added | Pending local execution |
| S3-04 | Second Officer reads first Officer's request list/summary | No other Officer's requests are exposed | Automated test added | Pending local execution |
| S3-05 | Admin reads correction queue or feedback review | HTTP 403 | Automated test added | Pending local execution |
| S3-06 | Invalid feedback rating/workflow/comment | HTTP 400 | Automated test added | Pending local execution |
| S3-07 | Officer attempts to spoof feedback role | Stored role is taken from session | Automated test added | Pending local execution |
| S3-08 | Officer reads feedback review endpoint | HTTP 403 | Automated test added | Pending local execution |
| S3-09 | Manager reads feedback review | Feedback record returned without submitter username | Automated test added | Pending local execution |
| S3-10 | Reject request with short decision reason | HTTP 400; request remains Pending | Automated test added | Pending local execution |
| S3-11 | Valid rejection | Status becomes Rejected; profile remains unchanged; audit status event written | Automated test added | Pending local execution |
| S3-12 | Valid approval | Profile field/revision changes and before/after audit event appears | Sprint 2 regression test retained | Pending local execution |
| S3-13 | Approve stale request | HTTP 409; no stale profile change | Sprint 2 regression test retained | Pending local execution |
| S3-14 | Authentication, privacy, directory, export, archive, lockout and backup/restore | Existing application behaviour remains intact | Existing test suite retained | Pending local execution |
| S3-15 | Full browser demonstration | Officer submission, Manager filtering/review, profile/audit verification and feedback page work | Manual test | Pending local execution |

## Static checks performed in the editing environment

- `node --check src/server.js` — passed.
- `node --check src/database.js` — passed.
- `node --check test/workflow.test.js` — passed.
- `tsc --allowJs --checkJs false --jsx preserve --noEmit --noResolve --skipLibCheck src/app.jsx` — completed without diagnostics (JSX syntax/parser check only).
- `npm ci --ignore-scripts --no-audit --no-fund` and a second `npm ci --no-audit --no-fund` attempt — timed out before dependency installation completed.
- `npm test` — attempted, but test execution stopped before any test case ran because the incomplete installation could not resolve `@electric-sql/pglite`. This is an environment/dependency blocker, not a passing or failing assertion result.

## Local execution record — complete this after running

| Date/time | Machine / Node version | `npm ci` | `npm test` | Browser workflow | Defects / evidence file |
|---|---|---|---|---|---|
| [Complete] | [Complete] | [Pass/Fail] | [Pass/Fail + test count] | [Pass/Fail] | [Add screenshot/log path] |
