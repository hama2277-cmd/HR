# HR-ProfileVault — Iteration 2 / Sprint 2 Report

> **Draft evidence report.** Complete the bracketed team, lecturer, feedback and Sprint 1 fields with your group's real records before submission. No stakeholder feedback, member contribution or Sprint 1 history has been invented.

| Item | Details |
|---|---|
| Course / assessment | Application Development — Continuous Assessment 04 |
| Project | HR-ProfileVault — Qaiwan International University HR Department |
| Group | G-05 (confirm against the current group register) |
| Iteration | 2 — Sprint 2 |
| Schedule / weight | Weeks 7–8 / 10% |
| Lecturer / date | [Add lecturer and announced due date] |
| Team members | [Add all members] |
| Data used | Fictional synthetic records only; no private university data |

## 1. Sprint 2 goal and changes since Sprint 1

**Sprint goal:** Turn the HR staff-profile prototype into a more complete workflow by adding a traceable staff-record correction process. An HR Officer can submit a correction request linked to a staff profile, and an HR Manager can approve or reject it. An approval updates the profile and writes an audit entry; a rejection records the decision without changing the profile.

**Changes since Sprint 1:** The supplied project README describes the earlier demonstrable baseline as login and a role-based dashboard. The exact Sprint 1 feedback, accepted backlog and demo notes were not included with the source files. Replace this paragraph with the group's actual Sprint 1 baseline and feedback, including dates and evidence. Do not present the feature history in this report as a verified Sprint 1 record until confirmed by the team.

## 2. Committed vs. completed backlog items

The original Sprint 2 commitment list was not supplied. The following is the implementation backlog completed in this project update; reconcile IDs, owners and commitments with the group's actual sprint board.

| ID | Backlog item | Priority | Implementation state | Evidence |
|---|---|---|---|---|
| HR-21 | Officer submits a correction request against an active QIU staff profile | High | Implemented in source | Change Requests screen; `POST /api/change-requests` |
| HR-22 | Validate staff ID, field, requested value and reason | High | Implemented in source | API validation and automated test cases |
| HR-23 | Manager views pending requests and approves/rejects them | High | Implemented in source | Manager review queue; `POST /api/change-requests/:id/review` |
| HR-24 | Apply approved change and preserve an audit trail | High | Implemented in source | Transactional profile update and audit entry |
| HR-25 | Prevent approving requests based on stale profile data | High | Implemented in source | Profile revision/current-value check |
| HR-26 | Record request status and review note | Medium | Implemented in source | Change request table and request history |
| HR-27 | Update interface branding using supplied QIU logo/blue palette | Medium | Implemented in source | `public/qiu-hr-logo.webp`, `public/styles.css` |
| HR-28 | Run the complete automated suite and capture browser evidence | High | Pending local dependency installation | Test instructions below; npm dependency download did not complete in this build environment |

## 3. New screens and implemented functionality

### Change Requests

- **Officer view:** Select an active synthetic staff profile, choose one of four public fields (full name, department, position or employment type), enter a valid requested value and provide a reason of 12–500 characters. Officers can create new general profiles but cannot directly edit existing ones; corrections go through Manager review.
- **Manager view:** View the review queue with staff ID, staff name, requester, old and requested values, reason and current status. Approve or reject a pending request and optionally record a review note.
- **Approval behavior:** The server rechecks that the profile is active and has not changed since the request was submitted. If it is unchanged, the requested public field is updated, the profile revision increments and an audit entry is created in the same database transaction.
- **Rejection behavior:** The request is marked Rejected, the reviewer and optional note are recorded, and the staff profile remains unchanged.
- **Access control:** Only HR Officers can submit requests. Only HR Managers can review them or directly edit existing profiles. Officers see their own requests; Managers see the queue. This keeps an Officer from bypassing the manager-review workflow.
- **Data protection:** The new request form intentionally excludes private contact and contract fields. Use synthetic data only.

Existing functions retained in the prototype include staff directory search and filters, profile create/edit, manager archiving and CSV export, audit history, role controls, lockout and session expiry.

## 4. Working user workflow

**Scenario:** A QIU HR Officer finds that a fictional staff member's department position is incorrectly recorded and requests a correction. The HR Manager checks the stated reason and either approves or rejects the request.

1. Start the app with `npm ci` and `npm start` from the project root; open `http://localhost:3000`.
2. Sign in as `officer_demo` using the password in the local `data/demo-accounts.txt` file.
3. Open **Change requests**. Select a fictional staff profile, choose the field to correct, select/type the requested value and provide a reason (at least 12 characters). Submit.
4. Sign out and sign in as `manager_demo` using the local credentials file.
5. Open **Change requests**. Confirm the request details, then approve or reject. Add a note when useful.
6. For an approval, open the staff directory and confirm the requested value is now on the profile. Open **Audit log** and confirm the change is recorded. For a rejection, confirm that the profile value remains unchanged and the request status is Rejected.

**Screenshots:** Add genuine browser screenshots to `docs/evidence/` after running the updated application locally. Capture (a) the Officer submission form, (b) the Manager pending-review card, (c) an approved/rejected request state and (d) the resulting profile/audit view. Do not include the credentials file, passwords, local database, private data or identifiable stakeholder information.

## 5. Test results / bug log

The automated test suite has been extended to cover successful submission, invalid field values, the Officer/Manager role boundary, approval, rejection, profile update and audit history. It also retains the existing tests for authentication, role restrictions, privacy, profile validation, search, archiving, lockout, session expiry and backup/restore.

| Test ID | Scenario | Expected result | Current recorded result |
|---|---|---|---|
| T-S2-01 | Officer submits a valid correction request | HTTP 201; request is Pending | Automated test added; execution pending |
| T-S2-02 | Manager attempts to submit a request | HTTP 403 | Automated test added; execution pending |
| T-S2-03 | Officer submits an unsupported department/position value | HTTP 400 | Automated test added; execution pending |
| T-S2-04 | Manager approves a pending valid request | HTTP 200; profile field/revision changes; audit item added | Automated test added; execution pending |
| T-S2-05 | Manager rejects a pending request | HTTP 200; status changes; profile is not changed | Automated test added; execution pending |
| T-S2-06 | Manager attempts to approve an already reviewed request | HTTP 409 | Automated test added; execution pending |
| T-S2-07 | Profile changes after request submission | Approval returns HTTP 409; stale request is not applied | Automated test added; execution pending |
| T-S2-08 | Existing regression suite | Existing workflow remains operational | Not executed in this build environment |

**Execution limitation:** Static syntax checks passed for the server, database, storage script and test file; the JSX source also passed a TypeScript parser/transpile check. These are syntax checks only. `npm ci` did not complete in the build environment because package downloads did not finish. Therefore the automated suite and browser workflow have not been represented as passing. On a laptop with internet access, run `npm ci` then `npm test`, fix any failures, and enter the actual date, result and evidence for each test below. The static-check record is saved in `docs/evidence/STATIC-CHECKS.txt`.

### Bug / defect log

| Bug ID | Description | Fix / status | Retest evidence |
|---|---|---|---|
| [Add] | [Describe a defect actually observed during local testing] | [Fix or open] | [Test ID / screenshot] |

## 6. Stakeholder comments and improvements

No second-round stakeholder feedback was supplied with the project files. Do not report invented comments as stakeholder feedback. Complete this table after a permission-safe review with an intended QIU HR user or a lecturer-approved role-play participant.

| Date | Participant role (anonymous) | Task observed / comment | Change made | Follow-up result |
|---|---|---|---|---|
| [Add] | [HR Officer / HR Manager / approved role-play] | [Record the actual comment without names/contact details] | [Feature or design change] | [Retest result] |

Suggested feedback prompts: Could the Officer identify the right staff profile? Was the requested field/value clear? Did the Manager have enough information to make a decision? Was the confirmation/status message clear? Record permission-safe notes only.

## 7. Group contribution log and retrospective

Complete this table using the team's actual work log, commit history, meeting notes and individual evidence. Do not assign invented tasks or claim unverified commits/reviews.

| Member | Assigned responsibility | Actual work completed | Evidence / date | Self-reflection |
|---|---|---|---|---|
| [Member 1] | [Add] | [Add] | [Commit / file / meeting note] | [Add] |
| [Member 2] | [Add] | [Add] | [Commit / file / meeting note] | [Add] |
| [Member 3] | [Add] | [Add] | [Commit / file / meeting note] | [Add] |
| [Add rows as needed] | | | | |

**Retrospective prompts:** What went well? Which requirement or test took longer than expected? What should the team change in planning, code review, testing or communication in Sprint 3? Which unfinished item must be carried forward?

**Tool/code acknowledgement:** This project update was prepared with AI-assisted code editing. The group must review, understand, test and acknowledge AI assistance and all external code, graphics, tools and dependencies in accordance with the course honesty policy. The supplied logo asset was provided for this project. Confirm the applicable attribution/permission before submission.

## 8. Priorities for Sprint 3

1. Complete local execution and regression testing of the new request workflow, including duplicate review and stale-profile conflict scenarios.
2. Conduct and document a second usability/feedback round with an intended user role or lecturer-approved participant; implement evidence-based interface improvements.
3. Add automated browser-level end-to-end tests and capture genuine screenshots of the full Officer-to-Manager workflow.
4. Add request search/filtering and clearer notification/decision history if prioritised by actual stakeholder feedback.
5. Finalise deployment/backup demonstration and confirm the lecturer's preferred demonstration environment.

## 9. Mapping new features to university/faculty requirements

| Approved unit need (confirm with lecturer) | Feature | Intended role | Institutional benefit | Evidence / scenario |
|---|---|---|---|---|
| HR needs a controlled way to correct inaccurate staff directory data | Profile correction request | HR Officer | Reduces informal/untracked edits and records the reason for a requested correction | Officer requests a fictional Lecturer-to-Research Assistant correction |
| HR management needs oversight before a correction is applied | Manager review and decision | HR Manager | Adds an explicit review step and decision record | Manager approves or rejects the request |
| HR needs an accountable record of profile changes | Audit entry on approval | HR Manager / authorised auditor | Shows actor, field, old value, new value and time | Approved request appears in audit history |
| Staff records must not be changed using stale information | Revision/current-value check | HR Manager | Prevents applying a request to a profile that changed after submission | Stale request is rejected with a conflict response |
| University data must be handled safely in the prototype | Fictional seed records and role restrictions | All roles | Supports demonstration without exposing real staff information | Synthetic `QIU-STF-###` profiles and `.invalid` email addresses |

**Approval/scope check:** The assessment sheet requires the app to address a genuine need for a specific university/faculty/department/unit and says the Week 2 topic approval and scope must be respected. Confirm that HR-ProfileVault and this correction workflow are covered by the group's lecturer-approved proposal before submission.

## 10. Data origin and permission statement

The project README describes the 50 starting staff profiles and three demo accounts as fictional. Seed emails use the reserved `.invalid` domain. The current implementation does not require private QIU HR data. Do not import actual staff names, personal contacts, contract details or stakeholder identities without explicit permission and lecturer approval. Record the test-data origin and any change in expected institutional benefit after the stakeholder review.

## 11. Submission checklist

- [ ] Sprint 1 baseline and feedback are documented with genuine evidence.
- [ ] Original Sprint 2 committed backlog and ownership are reconciled with this report.
- [ ] `npm ci` and `npm test` complete successfully on the submission machine.
- [ ] At least one complete Officer-to-Manager user workflow is demonstrated.
- [ ] Screenshots are captured from the running app using dummy/anonymised data.
- [ ] Failed tests, fixes and unfinished items are honestly recorded.
- [ ] Second-round stakeholder comments and resulting changes are documented, or the limitation is explicitly discussed with the lecturer.
- [ ] Each group member's actual contribution is recorded.
- [ ] AI assistance and third-party assets/dependencies are acknowledged as required.
- [ ] The lecturer confirms the approved project scope and local submission arrangements.
