# Sprint 3 — Team Summary and Things to Understand

This is a plain-language companion to `SPRINT-3-ITERATION-REPORT.md`. Read it before your demonstration so every member can explain what the application does and why the Sprint 3 changes matter.

## 1. What is HR-ProfileVault?

HR-ProfileVault is a prototype staff-record workspace for the QIU HR Department use case. It is not connected to the university's real HR database. The seeded employee-like records and demo accounts are fictional and must stay that way during class demonstrations.

The three roles have different responsibilities:

- **HR Officer:** searches and reads directory records, creates a new general profile, submits correction requests and submits workflow feedback. An Officer cannot directly edit an existing staff profile.
- **HR Manager:** reviews correction requests, approves or rejects them, edits existing profiles, manages the directory and reviews the audit log and workflow feedback.
- **System Administrator:** manages user accounts and roles and has restricted/redacted audit access. It is not an HR review role.

## 2. What was new in Sprint 3?

### A. Request search and filters

The Manager no longer needs to scan the whole request list manually. The Change Requests page can search by staff name, staff ID, requester or requested value, and filter by status and field. It also shows Pending, Approved and Rejected totals. The totals are role-scoped: an Officer only sees totals for their own submissions; a Manager sees the whole queue.

### B. A rejection must explain why

A Manager cannot reject a request with a blank or very short reason. The reason must be at least 8 characters. A rejection changes the request's status, but it does **not** change the staff profile. The rejection is also written to the Audit Log as a request-status event.

### C. A decision has to be traceable

Approval and rejection are different:

- **Approve:** the server checks that the staff profile has not changed since the request was created. If it is still current, it updates the requested profile field, increments the profile revision and writes the old/new values to the audit history in one database transaction.
- **Reject:** the server records the Manager's reason and the request status; the profile stays as it was. The Audit Log records Pending → Rejected.

The revision check is important. It stops a Manager from approving an old request based on an outdated profile value.

### D. Workflow feedback page

An Officer or Manager who has just completed a real task can select the workflow, give a 1–5 usability rating and write a 12–500 character comment. The Manager can review the results. The server records the authenticated user's role rather than trusting a role sent by the browser. The Manager's feedback screen does not show the submitter username.

This page makes it possible to collect targeted feedback, but it does not create real feedback by itself. Your group must arrange for an intended user or a lecturer-approved role-play participant to try the app and submit honest comments. Do not create fake feedback records.

## 3. The main end-to-end workflow to understand

1. Officer finds an active synthetic profile.
2. Officer selects the field to correct, enters the requested value and explains why.
3. The application creates a Pending request with the current value and profile revision.
4. Manager searches or filters the queue and reads the request context.
5. Manager either approves it or rejects it with a meaningful reason.
6. If approved, the profile changes and the audit log shows the old and new values.
7. If rejected, the profile remains unchanged and the audit log records the rejected decision.

This connects three parts of the application: **Change Requests → Staff Directory/Profile → Audit Log**. That is the main integrated workflow to demonstrate.

## 4. Technical ideas your group should be able to explain

- **Role-based access control:** the server checks the signed-in role for every protected operation. Hiding a button in the browser is not enough; the API also rejects unauthorised requests.
- **Server-side validation:** important inputs are checked again on the server. A user cannot bypass the minimum rejection reason or rating limits by changing the browser form.
- **Parameterised SQL:** search values are passed as query parameters rather than concatenated into SQL text, reducing SQL injection risk.
- **Database transaction:** the approval update and its audit record commit together. If an operation fails, the transaction rolls back so the profile does not change without its history entry.
- **Optimistic revision check:** each profile has a revision number. A request stores the revision it was created against. A later approval fails with a conflict if the profile revision changed.
- **Audit history:** records the actor and what changed. It supports accountability; it is not the same as the current staff profile.
- **Synthetic data:** `QIU-STF-###` records, demo accounts and reserved `.invalid` email addresses are classroom test data, not QIU personnel information.

## 5. How to demonstrate it

Prepare two browser sessions or sign in/sign out using the local credentials in `data/demo-accounts.txt`:

1. Officer: submit a correction request against a synthetic active profile.
2. Manager: open Change Requests, find the request using the search field and show its pending count.
3. Error case: attempt to reject with fewer than 8 characters. Explain that the API blocks the action and leaves the request Pending.
4. Complete the decision with a meaningful reason, or use a second request for approval.
5. For an approval, check the Staff Directory and Audit Log. For a rejection, prove the profile did not change and show the rejection audit event.
6. Ask a real intended-role participant to complete the Workflow Feedback form. Show the Manager feedback view only after a real comment is entered.

Use dummy/anonymised data only. Never put the demo password file or private records in screenshots.

## 6. What the group must finish before submission

- Run `npm ci` and `npm test` on the submission laptop. The test suite did not run in the editing environment because dependency installation was incomplete; do not claim that it passed yet.
- Start the app and manually perform both approval and rejection scenarios.
- Verify the new search filters, role-scoped totals and feedback restrictions.
- Collect genuine feedback from an intended user role or a lecturer-approved participant; record the exact feedback accurately and decide what to change.
- Implement and retest at least one improvement that is genuinely justified by the feedback, since the assessment demonstration asks for a feedback-driven change.
- Capture genuine screenshots of the workflow, error case, audit result and feedback review.
- Complete the team contribution log with real member names or approved identifiers, tasks, dates and evidence.
- Confirm the project scope is the same as the lecturer-approved proposal. Ask the lecturer before adding a scope change.
- Review every AI-assisted code change, understand it and acknowledge assistance/dependencies/assets as required by the course policy.

## 7. Honest status at this point

Implemented in the project source: request search/filtering, status totals, rejection-reason validation, rejection audit logging, workflow feedback submission/review, related automated test cases and Sprint 3 documentation.

Checked statically: JavaScript syntax checks for the server/database/test file and a JSX parser check completed without diagnostics.

Not yet verified: full dependency installation, `npm test`, built frontend, manual browser workflow and live screenshots.

Not yet supplied: real stakeholder feedback, feedback-driven change evidence, group contribution records and lecturer scope confirmation.
