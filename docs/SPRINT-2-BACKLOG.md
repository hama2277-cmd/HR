# Sprint 2 Backlog — HR-ProfileVault

> Implementation backlog drafted from the Iteration 2 assessment requirements. Replace or reconcile it with the group's approved sprint board and actual commitments.

| ID | User story / task | Acceptance criteria | Priority | State |
|---|---|---|---|---|
| HR-21 | As an HR Officer, I can submit a staff correction request linked to a profile. | Active profile, allowed field, valid requested value and 12–500 character reason are required; request starts Pending. | Must | Implemented in source; test execution pending |
| HR-22 | As an HR Officer, I can track my submitted requests. | Officer sees own requests and status, not other officers' requests. | Must | Implemented in source; test execution pending |
| HR-23 | As an HR Manager, I can review pending requests. | Manager sees staff context, old/new values, reason and requester. | Must | Implemented in source; test execution pending |
| HR-24 | As an HR Manager, I can approve or reject a request. | One-time decision; reviewer and optional note are recorded. | Must | Implemented in source; test execution pending |
| HR-25 | As HR, I need approved changes to be traceable. | Approval updates profile + revision and writes audit change in same transaction. | Must | Implemented in source; test execution pending |
| HR-26 | As HR, I need stale requests blocked. | Approval fails with conflict if profile revision/value changed since submission. | Must | Implemented in source; dedicated automated test still to add |
| HR-27 | As a QIU user, I need a consistent visual identity. | QIU logo and logo-aligned blue colors appear in the workspace. | Should | Implemented in source |
| HR-28 | As the project team, we need repeatable evidence. | Full npm test run and genuine browser screenshots are saved in evidence folder. | Must | Pending local installation and browser verification |
