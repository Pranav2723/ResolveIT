# ResolveIT Manual Testing Guide — Phase 6

**Purpose:** Run the prepared API and browser checks after the developer approves a disposable local test target. This guide is preparation only. No Phase 6 Postman or browser requests have been sent as part of Phase 6.1.

## 1. Safety and test data

Do not start live testing until the developer has approved the target and verified privately that the backend points to an authorized disposable database. Do not send test data to the development Atlas database. Do not share or ask Codex to inspect `.env`, passwords, tokens, MongoDB URIs, or other credentials. The exported Postman environment intentionally contains blank credential fields.

Registration and ticket creation write data. There is no user deletion endpoint. Use newly created disposable employee accounts and tickets only. The collection cleanup requests may delete only ticket IDs created and tracked in the current collection run; do not enter existing ticket IDs into those variables. Admin account provisioning is a separate development-only operation documented in `AUTHENTICATION.md`; public registration always creates an employee.

The automated backend suite uses in-memory model doubles and does not verify MongoDB. A successful health response reports connection state but does not by itself prove the tested CRUD behavior. Manual Postman results against a disposable database must be recorded separately from the automated suite.

## 2. Applications and files

- Backend API: `http://localhost:5001`
- Frontend: `http://localhost:5173`
- API prefix: `/api`
- Collection: `docs/postman/ResolveIT.postman_collection.json`
- Local environment template: `docs/postman/ResolveIT.postman_environment.json`
- Case record: `docs/TEST_CASES.md`
- Plan: `docs/TEST_PLAN.md`

Import the collection and environment JSON into Postman. Select the ResolveIT local environment. Keep all credential values in Postman's local/current-value store; do not export populated values. Never place secrets in collection-level variables, screenshots, source files, or documentation.

## 3. Private environment setup

After approval, the developer privately configures and starts the backend against the disposable database using the repository's normal setup instructions. Start the frontend in another terminal if doing browser tests. Open the frontend using the exact `localhost` origin shown above so it matches the configured local CORS origin.

Populate these Postman environment variables locally:

| Variable | Value / purpose |
| --- | --- |
| `base_url` | Keep `http://localhost:5001`. |
| `api_prefix` | Keep `/api`; request URLs append paths without a second `/api`. |
| `frontend_url` | Keep `http://localhost:5173`. |
| `employee_email`, `employee_password` | Unique disposable employee account to register. Use a password meeting the backend's 12–72 UTF-8-byte rule. |
| `second_employee_email`, `second_employee_password` | A different disposable employee account for ownership and assignment checks. |
| `admin_email`, `admin_password` | Separately provisioned disposable admin account, if an authorized admin test account is available. Public registration cannot create it. |
| `expired_token` | Optional already-expired token for the expiry case. If none is available, leave blank and record that request as skipped/Not Executed. Never put a live token into evidence. |
| `nonexistent_ticket_id` | Optional syntactically valid 24-hex ID confirmed not to exist in the disposable database; leave blank to skip the dependent 404 request. |
| `nonexistent_assignee_id` | Optional syntactically valid 24-hex ID confirmed not to identify a user in the disposable database; leave blank to skip that request. |
| `oversized_search` | A harmless string over 100 characters for the bounded-search validation request. |

`employee_token`, `second_employee_token`, user IDs, and ticket IDs are populated by successful requests. Do not paste existing-record IDs into those variables. The collection requires successful registration and login steps before dependent ticket requests.

## 4. Postman execution order

Run requests sequentially in this order. The Health Check request must be first: its pre-request script starts a new collection ticket-tracking session and clears the session allowlist. Do not run the cleanup folder against a previously used or manually populated session.

1. **01 - Health Check:** expect HTTP 200 and `status: "ok"`, `database: "connected"` for the authorized disposable target. A degraded response is a setup failure; stop before any write request.
2. **02 - Authentication:** register the two unique disposable employees; check duplicate registration; log in employee and the separately provisioned admin; check bad credentials, `/me`, missing/malformed token, and expired token if populated.
3. **03 - Employee Ticket Operations:** create and track two disposable tickets, then check employee list/read/edit/comment/search/status/category/priority/pagination requests. Ticket create responses populate the cleanup allowlist.
4. **04 - Administrator Ticket Operations:** check global list/read/edit/comment, assignment, clearing assignment, and unknown-assignee rejection using the disposable accounts.
5. **05 - Ticket Lifecycle:** run the primary disposable ticket through Open → In Progress → Resolved → In Progress → Resolved → Closed, then repeat Closed. Use the second ticket for prohibited transition, employee denial, invalid enum, and stale-state cases.
6. **06 - Input Validation:** run invalid payload and ID/query cases. Any request whose required placeholder is blank is expected to be skipped and must be recorded Not Executed, not passed.
7. **07 - Authorization and Security:** check missing/malformed token, cross-employee access, employee admin-action denial, and CORS preflight. This preflight check does not establish browser CORS behavior on its own.
8. **08 - Rate Limiting:** after completing all other API and browser work, restart the isolated backend process to clear its process-local login counter. Then run only this folder (do not rerun Health Check or earlier login requests). The six login attempts are expected to produce five 401 responses then a 429 in that fresh process. Do not repeat the burst against a shared or production service.
9. **09 - Test Data Cleanup:** run only after all checks. The pre-request guard skips a delete unless the ticket ID appears in the collection's current-session allowlist and an admin token is present. Verify both disposable tickets are gone. Do not attempt to remove test users; no user-delete route exists.

The lifecycle contenders are sent sequentially by a Postman collection run. The first moves the second disposable ticket from Resolved to Closed (`200`); the following attempt to move it back to In Progress should return `409`. This demonstrates stale/current-state rejection but does not test simultaneous database concurrency. Real concurrency remains covered only by deterministic automated simulations unless a separately approved integration harness is used.

## 5. Browser workflow

Use the disposable employee account and then the separately provisioned admin account. Record the case ID, browser/version, viewport, actual visible result, and screenshot name for each executed check.

### Employee

1. Register a unique employee through the registration page and confirm the account is assigned the employee role; log in and confirm the employee dashboard.
2. Create a ticket with valid required fields; verify the new ticket appears with Open status.
3. Check required fields, minimum/maximum lengths, invalid selection handling, visible field errors, focus behavior, and success/error feedback.
4. Open ticket details; add a comment; edit an owned Open ticket; verify the updated values persist.
5. Use search, filters, and pagination where the disposable dataset has enough records to make each result observable.
6. Verify the employee UI does not offer admin assignment, delete, or status controls. Do not treat hidden UI as proof of backend enforcement; use the Postman employee-denial cases as a separate check.
7. Trigger duplicate submission by activating the submit control twice while a request is pending if the local response timing permits; verify one ticket is created. Record Not Verified if timing does not allow a meaningful observation.

### Administrator

1. Sign out and sign in with the separately provisioned admin account; verify administrator dashboard and global ticket queue.
2. Assign the disposable ticket to the second disposable employee, clear the assignment, and verify each result.
3. Perform the approved status sequence, including Resolved → In Progress and the terminal Closed behavior.
4. Verify an unauthorized employee cannot perform admin-only operations through the API. UI absence alone is not an authorization test.
5. Delete only the disposable test tickets after recording all relevant results, or use the guarded cleanup folder.

## 6. Recording outcomes

For every case in `TEST_CASES.md`, update the actual result and status only after execution:

- **Passed:** observed result matches the expected result, with test method and evidence recorded.
- **Failed:** observed result differs; preserve safe, redacted evidence and describe impact.
- **Blocked:** could not run because a named prerequisite or target was unavailable.
- **Not Executed:** not attempted. A skipped Postman request is Not Executed.

Keep automated model-double results distinct from Postman/live backend, browser, and MongoDB integration outcomes. Do not call model-double tests “MongoDB integration tests.” Record whether each Postman request actually sent, its response status, and whether it wrote data. Avoid copying full response bodies if they contain personal data or tokens.

## 7. Data mutation and cleanup record

Before testing, record the disposable database/target label without its URI or credentials, disposable account labels without passwords, and the UTC/local start time. Record newly created ticket IDs only in the local Postman environment. Do not include any IDs or personal data in public evidence unless redacted. After cleanup, verify that only the two tickets created by the current collection run were deleted. User accounts remain in the disposable test database and should be managed only through an independently approved database procedure.

## 8. Screenshot handling

Capture genuine screenshots only after the corresponding activity occurs. Save them under `docs/screenshots/` using the exact suggested filenames below. These filenames are a checklist, not existing evidence. No Phase 6.1 screenshot has been captured or added. Do not embed or link a screenshot until the file exists and has been inspected.

Before saving, redact email addresses, names where not needed, passwords, Bearer/JWT values, MongoDB URIs, environment variables, personal data, and unrelated private tabs or notifications. Do not fabricate or recreate screenshots. Preserve original Phase 2–5 evidence.

## 9. Phase 6.1 screenshot capture checklist

| Suggested filename | Capture instruction |
| --- | --- |
| `phase-6-initial-git-status.png` | Terminal showing baseline commit and clean status before Phase 6.1 files were added. |
| `phase-6-planning-prompt.png` | The Phase 6.1 planning request in the editor/app with unrelated personal details hidden. |
| `phase-6-coverage-analysis.png` | Source/test review notes or coverage map showing planned areas and explicit test limitations. |
| `phase-6-test-plan.png` | `docs/TEST_PLAN.md` open at its scope, test strategy, and exit criteria. |
| `phase-6-test-cases.png` | `docs/TEST_CASES.md` open at representative cases with actual status fields visible. |
| `phase-6-postman-collection.png` | Imported collection tree and request descriptions; no populated secrets or tokens visible. |
| `phase-6-postman-environment.png` | Environment variable names and safe blank values only; never capture populated credentials. |
| `phase-6-manual-testing-guide.png` | `docs/MANUAL_TESTING_GUIDE.md` open at execution order and safety instructions. |
| `phase-6-json-validation.png` | Terminal showing successful local JSON/structural validation, if run. |
| `phase-6-baseline-frontend-tests.png` | Terminal with actual frontend test command and complete result. |
| `phase-6-baseline-tests.png` | Terminal with actual full test command and complete result. |
| `phase-6-baseline-build.png` | Terminal with actual production build command and successful result. |
| `phase-6-planning-git-status.png` | Terminal showing only the intended Phase 6.1 documentation/artifact changes and no generated/secret files. |
| `phase-6-planning-checkpoint.png` | Final Phase 6.1 checkpoint summary with live testing and Phase 6.2 clearly pending. |

This screenshot checklist does not imply that test requests, baseline commands, or screenshot capture have passed; record only actual evidence.

## 10. Stop point

Phase 6.1 ends with the plan, case catalog, collection/environment template, runbook, and preparation checks. Stop before running Postman or live browser workflows. Wait for explicit developer approval before beginning Phase 6.2, connecting to MongoDB, or performing live integration tests.

## 11. Phase 6.2 execution addendum — 2026-12-21

The developer subsequently reports running the Postman collection. The report and screenshot review are in [`API_TEST_REPORT.md`](API_TEST_REPORT.md). The instruction in §10 records the original Phase 6.1 stop point and is historical; Phase 6.2 was later authorized by the developer. Codex did not rerun the collection, access the backend, or connect to MongoDB.

The developer reports 69/69 passed, but screenshot review identified evidence discrepancies and gaps. In particular, an expired-token capture returns 200 rather than the expected 401; three cross-employee captures return 401 rather than 403; the oversized-search placeholder is unresolved; and cleanup placeholders are unresolved. The report maps all requests and screenshots and lists the specific evidence to recapture. It also records that no `Retry-After` header screenshot exists.

The backend was described as a local development backend. The supplied evidence does not establish the database as isolated/disposable. Until confirmed, do not represent the run as testing against a disposable database. Redact JWTs, user information, record IDs, and unrelated private UI from screenshots before commit. Preserve original screenshots separately if editing evidence; do not replace or alter test results to hide a discrepancy.

## 12. Phase 6.3 corrective evidence review — 2026-12-22

This addendum supersedes the Phase 6.2 follow-up status above. The developer reports corrective Postman testing; Codex reviewed only the saved evidence and static collection configuration. The current screenshot directory contains 78 Phase 6 files. The full test-by-test reconciliation and exact evidence filenames are in [`API_TEST_REPORT.md`](API_TEST_REPORT.md).

Current evidence shows `TC-AUTH-011` returning 401, each of the three `TC-SEC-004` requests returning 403, `TC-SEC-007` oversized search returning 400 with an over-100-character validation message, and the rate limiter returning 429. The primary-user reread partially supports that the denied edit/comment did not alter visible ticket state. It does not show a before/after comparison.

`TC-AUTH-013` remains Not Verified because the current expired-token screenshot is absent; the malformed-token capture is not a substitute. The two cleanup screenshots still show unresolved ticket-ID placeholders and do not prove deletion or current-run allowlist membership. The `Retry-After` header remains Not Verified because no screenshot displays the 429 response headers and the collection does not assert the header. Do not bypass the cleanup allowlist or infer that the earlier tickets were removed.

Before any Phase 6 evidence is committed, crop/redact the account/workspace chrome visible in all 78 captures. Also redact the JWTs in `phase-6-api-employee-login.png` and `phase-6-api-admin-login.png`, identity fields in the three current-user screenshots, and user/record IDs and test content in the ticket-response screenshots enumerated in the API report. No screenshots were modified in this review. Treat visible login JWTs as exposed and privately confirm expiry or have an authorized operator rotate the isolated test signing key if needed.

The developer-reported original total remains 69/69 reported; it is not independently verified as a corrected full run. No confirmed application defect is established. The Phase 6 evidence checkpoint is not fully ready for a verified 69/69 claim while expiry, cleanup, Retry-After, and screenshot redaction remain outstanding. Historical Phase 6.1 “preparation only” and “no screenshots yet” statements above describe their original checkpoint.

## 13. Current automated and manual evidence status — 2026-12-22

The latest automated application regression result is 40 backend tests plus 14 frontend helper tests (**54 passed, 0 failed, 0 skipped**), with a successful production build and JavaScript syntax checks. The added backend regression covers an oversized valid JSON request through `createApp`, HTTP 413, the safe error response, and zero model calls. These backend results use in-memory model doubles and local listeners; they do not verify real MongoDB CRUD. Frontend tests do not render React components or run a browser.

Developer-reported manual UI outcomes are recorded individually in `DEVELOPMENT_LOG.md`. Registration, login, employee/admin dashboard display, and the configured local CORS origin have specific reported outcomes. Ticket creation, editing, comments, searching, filtering, pagination beyond the displayed first page, assignment, lifecycle interaction, deletion, rendered form validation, and browser duplicate-submit behavior remain Not Verified where no outcome-specific result was supplied. Developer-reported responsive/accessibility checks are not represented as an automated audit.

The screenshot review still leaves the genuine expired-token result, `Retry-After` header, current-session cleanup, and some partial Postman evidence unresolved. The reported 69/69 is not independently verified as a corrected run. Redact Phase 6 screenshots and complete the repository sensitive-information audit before any submission or push; this guide does not mark those tasks complete.
