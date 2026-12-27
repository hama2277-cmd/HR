# Sprint 2 Test Log

Record only tests actually run against the current build. Test date: [YYYY-MM-DD]  Tester: [anonymous role / member initials]

| Test ID | Setup / action | Expected result | Actual result | Pass/Fail/Blocked | Evidence |
|---|---|---|---|---|---|
| T-S2-01 | Sign in as Officer; submit a valid request against a synthetic active profile. | Request saved as Pending and shown in Officer history. | [Record] | [Record] | [Screenshot/log] |
| T-S2-02 | As Manager, view the change request queue. | Request details and requester are visible. | [Record] | [Record] | [Screenshot/log] |
| T-S2-03 | Attempt a request with an invalid field/value or too-short reason. | Server rejects invalid input; no request is stored. | [Record] | [Record] | [Screenshot/log] |
| T-S2-04 | Manager approves a valid pending request. | Profile field updates, revision increments, request is Approved and audit entry exists. | [Record] | [Record] | [Screenshot/log] |
| T-S2-05 | Manager rejects another pending request. | Request becomes Rejected; target profile does not change. | [Record] | [Record] | [Screenshot/log] |
| T-S2-06 | Try to review the same request twice. | Second decision returns conflict; first decision remains. | [Record] | [Record] | [Screenshot/log] |
| T-S2-07 | Change a profile after a correction request is submitted, then approve the stale request. | Approval is blocked; stale value is not applied. | [Record] | [Record] | [Screenshot/log] |
| T-S2-08 | Run `npm test`. | All automated tests pass. | [Record] | [Record] | [Terminal output] |

## Environment

- Node.js: [record `node --version`; project requires >=22.9]
- OS / browser: [record]
- Install: `npm ci`
- Test command: `npm test`
- Run command: `npm start`
- Test data: fictional seed records in an isolated local database; no private QIU records.

## Bug log

| Bug ID | Reproduction steps | Expected | Actual | Fix / owner | Retest |
|---|---|---|---|---|---|
| [Add only observed issues] | | | | | |
