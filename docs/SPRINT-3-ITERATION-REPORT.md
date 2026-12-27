# HR-ProfileVault — Iteration 3 Report (Sprint 3)

**Assessment:** Continuous Assessment 05 — Iteration 3 / Third Deliverables  
**Schedule:** Weeks 9–10 · **Weight:** 10% · **Deadline:** As announced by the lecturer  
**Project:** HR-ProfileVault — Qaiwan International University (QIU) HR Department prototype  
**Data:** Synthetic demonstration data only

> Evidence status: this report distinguishes implemented source changes from tests and stakeholder evidence that still require a local run or real participant. Do not mark pending items as complete until the team has collected the evidence.

## 1. Sprint 3 goal and baseline

Sprint 3 builds on the Sprint 2 profile-correction workflow. Sprint 2 already connected an HR Officer's correction request to an HR Manager's decision, a profile update on approval, and a profile audit record. The Sprint 2 handoff listed request search/filtering, clearer decision history, further end-to-end verification, stakeholder feedback and screenshots as follow-up priorities.

**Sprint 3 goal:** Make the correction workflow easier to operate and verify; record review decisions consistently; add a permission-aware way to collect usability feedback; and strengthen integration tests and technical documentation.

**Institutional problem addressed:** In the proposed QIU HR Department use case, staff directory corrections need a controlled, traceable path. Officers should be able to request a correction, Managers should review it, and a decision should not silently modify the staff record. The project must be checked against the group's lecturer-approved proposal before submission; this report does not claim to replace or expand that approval.

## 2. Planned vs. delivered scope

| Sprint 3 item | Status in this package | Notes / evidence needed |
|---|---|---|
| Search the correction queue | Implemented in source | Search covers staff name, staff ID, requester and requested value. API supports status and field filters. Runtime test pending. |
| Filter by request status and field | Implemented in source | Pending / Approved / Rejected and supported profile fields. Runtime test pending. |
| Show request status totals | Implemented in source | Summary is scoped to the signed-in Officer's own requests, or all requests for a Manager. Runtime test pending. |
| Record rejection reasons | Implemented in source | Rejection requires a reason of at least 8 characters; server validates it. Runtime test pending. |
| Audit Manager rejection decisions | Implemented in source | Rejected decision creates an audit entry without changing the staff profile. Runtime test pending. |
| Collect targeted workflow feedback | Implemented in source | Officers and Managers can submit workflow, 1–5 rating and comment. Actual stakeholder entries still need to be collected. |
| Review feedback | Implemented in source | Managers can see feedback role, workflow, rating, comment and time; submitter username is not shown in the review API response. Runtime test pending. |
| Integration / permission / validation tests | Added to automated test file | The full test suite has not been executed in this build environment because `npm ci` did not finish. Run locally before claiming tests pass. |
| Screenshots / live demonstration | Pending | Capture from the running app with dummy data after local verification. |
| Stakeholder change based on feedback | Pending real evidence | Do not invent a participant comment or claim that a design change was caused by feedback until a real session is recorded. |
| Team contribution log | Template provided | Complete with actual member tasks, dates and evidence. |

## 3. New and integrated features

### 3.1 Correction request queue improvements

- Search correction requests by staff name, staff ID, requester or requested value.
- Filter requests by status and requested field.
- Display Pending, Approved and Rejected totals.
- The API validates status, field and search length rather than trusting arbitrary client filters.
- Officers receive only their own request records and counts. Managers can review the complete queue.

### 3.2 Stronger review decisions

- A Manager must provide at least 8 characters when rejecting a request. An empty or too-short rejection reason is rejected by both browser-side validation and the API.
- A rejection changes the request status but does not change the staff profile.
- A rejection creates an audit event showing `Request status: Pending → Rejected`.
- Approval continues to update the selected profile field and increment its revision in the same database transaction as the profile-change audit event.
- Approval still checks the profile revision and original field value. If the profile changed after the request was submitted, approval is blocked and the Officer must submit a fresh request against the current record.

### 3.3 Targeted workflow feedback

- Officers and Managers can submit feedback against a named in-app workflow: Staff directory, Profile correction request, Manager review or Audit history.
- Each entry includes a rating from 1 to 5 and a comment of 12–500 characters.
- The server derives the role and submitter account from the authenticated session; a client cannot claim to be another role.
- The feedback review API is Manager-only. It omits the submitter username from the displayed record while retaining it in the database for internal traceability.
- The form warns participants not to submit real staff names, contact details or private HR information.
- **No stakeholder response is pre-populated.** The feature is a collection mechanism; the team must invite an intended user role or lecturer-approved role-play participant and record the actual results.

## 4. Screens and data flows

### Screen changes

1. **Change requests:** adds search, status/field filters and status totals above the Officer history or Manager review queue.
2. **Review action:** asks for a rejection reason; short reasons are blocked. Approved and rejected outcomes remain visible on the request card.
3. **Workflow feedback:** new page for an Officer or Manager to submit a rating and comment. Managers also see the collected feedback entries.
4. **Audit log:** now includes rejected request decisions as well as actual profile-field changes.

### Main correction workflow

```text
HR Officer signs in
        |
        v
Select active synthetic staff profile
        |
        v
Submit field + requested value + reason
        |
        v
Request saved as Pending
        |
        v
HR Manager searches / filters review queue
        |
        +------------------------------+
        |                              |
        v                              v
     APPROVE                         REJECT
        |                              |
        v                              v
Check profile revision          Require rejection reason
and original value                    |
        |                              v
        v                       Set request = Rejected
Update profile + revision             |
        |                              v
        v                       Write rejection audit event
Write before/after audit              |
        |                              |
        +---------------+--------------+
                        |
                        v
             Officer / Manager sees result
```

### Feedback collection flow

```text
Officer or Manager completes a workflow
        |
        v
Select workflow + rating + comment
        |
        v
Server validates fields and derives account role
        |
        v
Store feedback record (no private staff record is required)
        |
        v
Manager reviews role-labelled feedback
        |
        v
Team records actual comment, decision and any change in the feedback log
```

## 5. University requirement mapping and realistic scenario

| QIU HR need to confirm against the approved proposal | Feature in this increment | Institutional benefit | Realistic dummy-data scenario | Evidence |
|---|---|---|---|---|
| HR needs to find an open or completed correction request without scanning every item | Request search, status filter and field filter | Reduces manual queue review effort and makes pending work easier to identify | A Manager searches for `QIU-STF-001`, filters to Pending and reviews a position request | Filtered queue screenshot + API test |
| HR should know how many requests need action | Role-scoped status totals | Helps the Manager identify pending work and lets Officers track their own request outcomes | Manager sees Pending/Approved/Rejected totals; an Officer sees only their own totals | Summary endpoint test + dashboard screenshot |
| A rejected correction should have a clear reason and not silently alter a staff profile | Required rejection note + decision audit event | Improves accountability and reduces ambiguity for follow-up work | Manager rejects a name correction with a written reason; profile name remains unchanged | Request card + audit screenshot + test |
| HR needs feedback from intended users to improve the workflow | Role-targeted feedback capture and Manager review | Creates a consistent place to record task-specific usability comments | Lecturer-approved participant completes a correction task, rates the process and identifies a confusing step | Actual feedback entry and decision log (not yet collected) |
| Staff data must remain protected in a classroom demonstration | Synthetic records, session role checks and limited feedback fields | Avoids disclosing private QIU employee data | Demonstration uses the pre-seeded `QIU-STF-###` profiles and demo accounts | Test-data statement + screenshots with no credentials |

**Approval check:** The assessment requires a genuine problem for a specific university unit and says the approved proposal scope must not be changed without permission. Confirm that the HR Department scenario and the feedback support page are covered by the lecturer-approved topic. If they are not, ask the lecturer before presenting the new page as an approved institutional feature.

## 6. Test cases, defects and fixes

The automated test file now covers the added Sprint 3 API paths alongside the existing Sprint 2 and core application tests. The source tests include:

| Test ID | Scenario | Expected result | Current evidence status |
|---|---|---|---|
| S3-01 | Manager filters requests by status, field and staff ID | Only matching requests returned | Test added; local execution pending |
| S3-02 | Invalid request status filter | HTTP 400 | Test added; local execution pending |
| S3-03 | Officer requests their status summary | Counts include only that Officer's submissions | Test added; local execution pending |
| S3-04 | A second Officer reads the first Officer's requests | No other Officer's requests or counts are exposed | Test added; local execution pending |
| S3-05 | Admin attempts to read the correction queue / feedback | HTTP 403 for restricted endpoints | Test added; local execution pending |
| S3-06 | Feedback rating outside 1–5, invalid workflow or short comment | HTTP 400; no row accepted | Test added; local execution pending |
| S3-07 | Officer submits feedback with a spoofed role field | Stored role comes from authenticated session, not request body | Test added; local execution pending |
| S3-08 | Officer attempts to read Manager feedback review | HTTP 403 | Test added; local execution pending |
| S3-09 | Manager reads feedback | Feedback is returned without submitter username | Test added; local execution pending |
| S3-10 | Manager rejects with a reason shorter than 8 characters | HTTP 400; request remains Pending | Test added; local execution pending |
| S3-11 | Manager rejects with a valid reason | Request becomes Rejected, profile stays unchanged, audit event is recorded | Test added; local execution pending |
| S3-12 | Manager approves a current request | Profile field changes, revision increments, audit entry is recorded | Existing integration test retained; execution pending |
| S3-13 | Manager approves a stale request | HTTP 409; stale change is not applied | Existing Sprint 2 regression test retained; execution pending |
| S3-14 | Core authentication, privacy, directory, export, archive and backup/restore regression | Existing behaviour remains intact | Existing suite retained; execution pending |

### Verification actually performed in the editing environment

- `node --check src/server.js` — passed.
- `node --check src/database.js` — passed.
- `node --check test/workflow.test.js` — passed.
- TypeScript JSX parser invocation (`tsc --allowJs --checkJs false --jsx preserve --noEmit --noResolve --skipLibCheck src/app.jsx`) — completed without diagnostics; this is a syntax/parser check, not a bundled browser build.
- `npm ci --ignore-scripts --no-audit --no-fund` did not complete before the execution timeout. Therefore `npm test`, the built frontend and the browser workflow have **not** been verified in this environment.

### Defect / risk register

| ID | Risk / possible defect | Priority | Owner | Next action |
|---|---|---|---|---|
| R3-01 | Runtime behaviour of Sprint 3 endpoints has not yet been verified with installed dependencies | High | [Assign] | Run `npm ci` and `npm test`; record actual output |
| R3-02 | No actual intended-user feedback is present in the package | High | [Assign] | Arrange one permission-safe Officer/Manager feedback session |
| R3-03 | No genuine Sprint 3 browser screenshots are included | High | [Assign] | Capture required screens with synthetic data after tests pass |
| R3-04 | The selected HR use case must be checked against the lecturer-approved proposal | High | [Assign] | Compare approved proposal and ask lecturer if unclear |

## 7. Privacy and data-handling decisions

- Keep the 50 pre-seeded staff profiles fictional; use no real QIU HR database or employee records.
- The profile correction form excludes private contact and contract fields. It asks for a reason but warns users not to include sensitive personal details.
- Officers can see their own correction requests and counts; Managers can see the review queue. The feedback submission endpoint accepts Officer and Manager roles; only Managers can review the feedback list.
- Feedback comments are limited to 12–500 characters. The account role is taken from the authenticated session. The review response omits the submitter username, though the username is retained in the database for internal traceability.
- User text is rendered as text in React, not injected as HTML.
- The existing application encrypts private profile fields and audit change payloads; password hashes use bcrypt. Keep `data/`, `data/vault.key`, `.env` and `data/demo-accounts.txt` private and out of source control/screenshots.
- Do not include actual participant names, phone numbers or email addresses in the report. Record a participant by role or approved anonymous code, with permission.

## 8. Community feedback and change requests

The project now includes a feedback form, but **no real stakeholder feedback was supplied with the uploaded files or collected during this code update**. Do not write invented comments in this section.

After a participant completes a real task, copy the permission-safe feedback into `SPRINT-3-FEEDBACK-LOG.md`. For every comment, record whether it is an actual requirement or a new suggestion, the team's decision (accept/defer/reject), why, the implementation change, and its retest. Record scope changes separately and get lecturer approval before changing the approved project scope.

## 9. Group contribution log and retrospective

Use `SPRINT-3-TEAM-LOG.md`. Each member should enter their actual task, files or commit evidence, date and reflection. A plain-language explanation of the roles, workflow, key technical concepts and outstanding team actions is in `SPRINT-3-TEAM-SUMMARY.md`. Do not assign work to a member who did not do it, and do not claim AI-generated edits as an individual member's unaided work.

**Initial retrospective prompts for the team:**
- Did the correction workflow remain understandable from Officer submission through Manager decision to profile/audit verification?
- Were errors clear enough to explain to an intended user?
- Which test or local setup problem delayed verification?
- What feedback changed an implementation decision, and what evidence proves the change?
- Which Sprint 4 item can realistically be finished with the remaining time?

## 10. Sprint 4 high-priority backlog

| Priority | Proposed work | Acceptance criteria |
|---|---|---|
| P0 | Execute full local tests and browser workflow | `npm ci`, `npm test` and a manual Officer→Manager→profile/audit demonstration complete; failures and fixes are logged |
| P0 | Collect intended-user feedback and implement one justified improvement | At least one permission-safe feedback session is recorded; team documents accepted/deferred suggestion and retest; lecturer confirms scope if needed |
| P0 | Capture demonstration evidence | Screenshots show request submission, filtered Manager queue, one rejection/error scenario, final profile/audit result and feedback review; no credentials/private data |
| P1 | Add browser-level end-to-end automation | Automated browser test follows a request from submission through approval/rejection and verifies profile/audit outcome |
| P1 | Add queue pagination and operational notification indicator | Large request queues remain usable; pending count is clear and does not expose another Officer's requests |
| P1 | Refine feedback analysis | Managers can group feedback by workflow and rating; no personal contact data is required |
| P2 | Accessibility and usability polish | Keyboard navigation, focus states, labels and mobile layout are reviewed with an intended user |

## 11. Demonstration plan

1. Sign in as `officer_demo` and submit a correction request against a fictional active profile. Use a reason that explains the requested correction without including personal information.
2. Submit one workflow-feedback entry as an intended-user participant only after completing the task. Do not create fake feedback to decorate the demo.
3. Sign in as `manager_demo`. Open Change Requests, show the Pending total, search for the staff ID and filter by Pending / field.
4. Demonstrate the error case by attempting a rejection with fewer than 8 characters; show that it is blocked and the request remains pending.
5. Reject the request with a meaningful reason, or create a second request and approve it. Show that rejection does not change the profile, while approval changes the selected field and increments its revision.
6. Open Audit Log and show the rejection decision and/or approved old-to-new value.
7. Open Workflow Feedback as Manager and explain the role-labelled results without showing account credentials or personal details.

The assessment sheet asks the demonstration to show two connected modules/workflows, an error-handling case and a change made from stakeholder feedback. Step 7 only counts as the final feedback requirement once an actual participant comment has been recorded and a resulting change has been implemented and retested.

## 12. Submission readiness checklist

- [ ] Confirm QIU HR scope matches the lecturer-approved proposal.
- [ ] Run `npm ci` successfully on the submission laptop.
- [ ] Run `npm test` and record the actual pass/fail output.
- [ ] Start `npm start` and manually complete at least one approval and one rejection path.
- [ ] Verify request privacy, feedback permissions and error handling.
- [ ] Collect and log genuine targeted feedback; identify actual requirements vs new suggestions.
- [ ] Implement and retest a change justified by real feedback.
- [ ] Capture genuine screenshots and add them to `docs/evidence/`.
- [ ] Complete group contribution log and retrospective with true evidence.
- [ ] Update backlog states and assign open risks to real team members.
- [ ] Acknowledge AI assistance, graphics, external tools and dependencies as required by course policy.
- [ ] Rehearse the demonstration and confirm deadline / delivery channel with the lecturer.
