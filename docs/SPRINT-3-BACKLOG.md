# Sprint 3 Backlog — HR-ProfileVault

This backlog extends the Sprint 2 correction-request process. Reconcile it with the group's approved board and actual work before submission.

| ID | User story / task | Acceptance criteria | Priority | State |
|---|---|---|---|---|
| HR-29 | As a Manager, I can search and filter correction requests. | Search staff name/ID, requester or requested value; filter status and field; invalid filters return 400. | Must | Implemented in source; runtime test pending |
| HR-30 | As an Officer or Manager, I can understand request workload and outcomes. | Status totals are returned; Officer totals are own-only; Manager totals cover the queue. | Must | Implemented in source; runtime test pending |
| HR-31 | As a Manager, I must give a reason when rejecting a request. | Rejection note is 8–300 characters; shorter notes return 400 and do not decide the request. | Must | Implemented in source; runtime test pending |
| HR-32 | As HR, I need rejected requests included in the audit trail. | Rejection creates a status audit event and does not change the profile. | Must | Implemented in source; runtime test pending |
| HR-33 | As an intended Officer/Manager user, I can record workflow feedback. | Workflow selection, integer 1–5 rating and 12–500 character comment are validated; role comes from session. | Must | Implemented in source; runtime test pending |
| HR-34 | As a Manager, I can review permission-safe feedback. | Manager-only listing; review response omits submitter username; comments are role/workflow/rating labelled. | Must | Implemented in source; runtime test pending |
| HR-35 | As the team, we can prove Sprint 3 works. | Full tests and browser walkthrough pass; defect log and screenshots are saved. | Must | Test code added; npm install/runtime verification/screenshots pending |
| HR-36 | As the team, we can show feedback-driven iteration. | At least one real intended-user session is recorded; team documents the decision, implemented change and retest. | Must | Pending participant session |
| HR-37 | As the team, we can plan a realistic Sprint 4. | Prioritised remaining items have acceptance criteria and owners. | Must | Proposed list drafted; team to assign owners |
