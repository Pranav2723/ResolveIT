# Development Log

## 2026-12-20 — Phase 1: Requirements and setup

- Read the supplied assessment brief and recorded its features, security constraints, required documentation, testing requirements, and five user-reserved Code0 activities in `PROJECT_PLAN.md`.
- Inspected the workspace: no existing application files or project conventions were present; Git is on `main` with no commits.
- Checked the local toolchain: Node.js `v23.11.1`, npm `11.12.1`.
- Added the phased plan, proposed architecture, scope, assumptions, and environment snapshot to `PROJECT_PLAN.md`.
- No dependencies were installed, no database connection was made, and no application tests were run in this phase.
- Phase 2 began after explicit user approval.

## 2026-12-20 — Phase 2: Backend foundation and data model

- Added a root npm project with Express, Mongoose, dotenv, Helmet, and CORS dependencies. Installed versions: Express `5.3.0`, Mongoose `9.13.6`, dotenv `18.0.10`, Helmet `9.0.0`, and CORS `2.8.6`. npm reported zero known vulnerabilities in the install audit.
- Added `.env.example` with development settings and an Atlas URI placeholder; added `.gitignore` rules for environment secrets, dependencies, generated output, logs, and macOS metadata.
- Added environment loading/port validation, Mongoose connect/disconnect helpers, separate Express app and server entry point, graceful shutdown handling, and a database-aware `GET /api/health` route.
- Added the initial `User` schema with normalized unique email, role, timestamps, and `passwordHash` excluded from normal query/JSON output.
- Added the initial `Ticket` schema with unique generated public ticket ID, required ticket fields, embedded comments, timestamps, and list indexes. This is the draft for the required Code0 review; no Code0 use or edits have been claimed.
- Added centralized 404/error middleware with safe responses for application errors, malformed JSON, Mongoose validation/cast errors, and duplicate keys. Internal errors and database connection details are not sent to clients or printed.
- Checks: JavaScript syntax checks passed; model smoke check passed for defaults, generated ticket ID, password hash serialization, and invalid-ticket rejection; HTTP smoke check passed for disconnected health (`503`), unknown route (`404`), and malformed JSON (`400`); `git diff --check` passed.
- At that point in the development sequence, no MongoDB connection or database-backed tests were run because no development Atlas URI was available in the workspace. Phase 3 had not started; the next checkpoint was the user's CodeZero ticket-schema review, which was completed later as recorded below.

## 2026-12-20 — Phase 2 follow-up: Atlas configuration and startup verification

- Updated environment loading to read `server/.env` independently of the shell working directory. Required values are checked without printing them: MongoDB URI format, JWT secret presence/length, `NODE_ENV`, port, and client origin.
- Moved the sample configuration to `server/.env.example` and checked that Git ignores `server/.env` while leaving the example trackable. The `.gitignore` rules passed this check.
- Re-ran syntax and model smoke checks successfully. Config validation smoke checks passed for test-only valid settings and rejected missing JWT secret, malformed port, and invalid MongoDB URI; the captured validation errors contained no test secret. HTTP smoke checks passed using test-only values and no database connection; disconnected health remained `503`, unknown routes `404`, and malformed JSON `400`.
- Inspected only environment key presence, never values. The configured ignored file was at `server/src/.env`, not the documented `server/.env`; moved it to `server/.env` without reading or changing contents.
- `npm start` then connected to MongoDB Atlas and logged the API listening on the configured port (`5000`). A host-side request to that port reached the macOS Control Center/AirTunes responder instead of ResolveIT. For an unambiguous live verification, started the same Express app with the real Atlas settings and a temporary port override (`49152`); Mongoose connected and `GET /api/health` returned `200` with `database: connected`. The temporary process shut down cleanly.
- The first development-mode launch hit Node's watch limit (`EMFILE`) before app startup. Updated the dev script to watch only `server/src`; no further dev-mode result is claimed.
- At the end of this follow-up, no secrets had been printed, no CodeZero work had yet been performed, and Phase 3 had not started. Activity 1 was pending at that point and was completed later as recorded below.


### MongoDB Database Security Configuration

- Configured MongoDB Atlas database user privileges.
- Applied the principle of least privilege using the readWrite role.
- Restricted application access to the resolveit database.
- Configured network access for the current development IP address.
- Avoided exposing database credentials in source code.

**Purpose:** Improve database security by granting only the permissions required by the application.

## 2026-12-20 — Backend port default update

- Changed the backend fallback port and `server/.env.example` to `5001`, avoiding the host's macOS Control Center/AirTunes listener on port `5000`.
- Updated the architecture and Phase 2 status documentation. Earlier startup and health-check notes retain the ports used at the time of those checks.
- `server/.env` was not read or modified; the user will update its port setting manually. No credentials were exposed, the Ticket schema was not changed, and Phase 3 was not started.


### Backend Port Conflict
**Date:** 20 December 2026
**Problem:** The Express backend was configured to use port 5000, which was already occupied by the macOS Control Center/AirTunes service.
**Root Cause:** A local operating system service was using the same network port required by the backend.
**Solution:** Changed the backend default and environment example to port `5001`. The user updated the MongoDB Atlas IP Access List after the separate connection failure.
**Manual Verification (reported by the user):** Started the Express backend on port `5001` and requested `GET http://localhost:5001/api/health`.
**Result:** HTTP `200 OK`; response reported `status: ok` and `database: connected`.
**Evidence:** screenshots/05-health-api-verification.png

## 2026-12-20 — Phase 2 completion and CodeZero Activity 1

- The user completed the Ticket schema review with CodeZero using OpenRouter. CodeZero examined ten areas and made seven focused recommendations; the evaluation and each decision are recorded in `CODE0_USAGE.md`.
- The user accepted documentation-only improvements and manually updated the ticket ID generation comment and comments describing the purposes of the three existing indexes. The fields, validations, defaults, enums, timestamps, and index declarations were preserved. No CodeZero implementation of these manual comment changes is claimed.
- The user reported that MongoDB Atlas connectivity temporarily failed. They updated the Atlas IP Access List and confirmed connectivity was restored.
- Manual verification reported by the user: Express started on port `5001`; `GET /api/health` returned HTTP `200 OK` with `status: ok` and `database: connected`.
- Independent checks in this completion pass: `node --check server/src/models/Ticket.js` passed; no-database Mongoose validation and schema metadata checks passed; Git confirmed `server/.env` is ignored.
- No MongoDB CRUD operations, database-side index creation/inspection, or duplicate-key enforcement were tested. Phase 2 was complete at this point; Phase 3 then awaited approval.

## 2026-12-20 — Phase 3 authentication and authorization

- Installed `bcryptjs` `3.0.3`, `jsonwebtoken` `9.0.3`, `express-rate-limit` `8.7.6`, and `zod` `4.6.7`; npm's install audit reported zero known vulnerabilities.
- Added bcryptjs password hashing, configurable HS256 JWT expiration, strict Zod registration/login validation, Bearer authentication, role and owner/admin authorization helpers, and separate IP rate limits for login and registration.
- Public registration rejects unknown fields such as `role` and assigns `employee` in server code. Duplicate emails return a generic `409`, including when a creation race raises MongoDB error `11000`. API user objects are built from an explicit public-field allowlist.
- Added `POST /api/auth/register`, `POST /api/auth/login`, and authenticated `GET /api/auth/me`. The backend default remains port `5001`; `JWT_EXPIRES_IN` defaults to `1h` and can be configured in `server/.env`.
- Added `npm test` with ten isolated HTTP/auth tests using a fake in-memory User model. Actual result: 10 passed, 0 failed. Coverage includes successful and invalid registration, client role rejection, duplicate email and simulated E11000 race, successful/incorrect-password login, missing/invalid/expired tokens, role and ownership authorization, password-hash exclusion, and rate limiting.
- The E11000 case is simulated by the test repository. No MongoDB connection, Atlas mutation, CRUD operation, or live unique-index enforcement was exercised in Phase 3 tests.
- At this original Phase 3 completion checkpoint, CodeZero Activity 2 was pending; the user later completed it independently. See the Phase 3 security review follow-up below. Phase 4 had not started.

## 2026-12-20 — Phase 3 security review follow-up

- The user completed CodeZero Activity 2 independently in VS Code with OpenRouter. It was a read-only review: CodeZero did not modify files or run tests. The user reported 10/10 pre-hardening tests passing and JavaScript syntax checks passing. Findings, reported severities, original recommendations, decisions, and the user-provided screenshots are recorded in `CODE0_USAGE.md`.
- Independently confirmed the actionable source findings: missing-account logins skipped bcrypt comparison; no per-email failed-login state existed; proxy trust was implicit; bcrypt cost input was not validated; and tests did not cover JWT algorithm/claim/signature rejection. Existing JWT verification already restricted HS256, issuer, audience, and expiry, so AUTH-15 required tests and not a change to verification logic.
- Added a controller-local valid dummy bcrypt hash at the configured cost so known and unknown/temporarily blocked login paths perform a comparison and retain the same generic `401`. This reduces a direct timing signal but does not claim identical response times.
- Added a bounded in-memory per-email failed-login store: normalized identifiers, temporary throttling after five failures, a 15-minute lockout, successful-login reset, expired-entry cleanup, and a 10,000-entry cap. Existing IP rate limits remain. Both state stores are process-local and need shared storage for multi-instance enforcement.
- Set Express `trust proxy` explicitly to `false` by default and documented that production proxy trust must be configured only for the verified deployment chain. No `express-rate-limit` proxy option or dependency was added.
- Added password hash cost validation: 12 outside `NODE_ENV=test`; controlled test-only values are limited to integers 4–16. Added rejection tests for invalid, fractional, string, and out-of-bound values.
- Added JWT rejection tests for unsigned tokens, unsupported algorithms, wrong secret, issuer or audience mismatch, tampered signature, and expiry. No token verifier change was needed.
- Verification: the first sandboxed `npm test` invocation could not start loopback listeners (`EPERM`). The suite was rerun with loopback test access; actual result was **15 passed, 0 failed**. The original ten Phase 3 tests remain present and passed, with five security tests added. `node --check` passed for every JavaScript file under `server/src` and `server/test`.
- Tests use a fake in-memory User model and temporary loopback HTTP listeners. The E11000 path is simulated. No `.env` file was opened or modified; no credentials were printed; no Atlas connection, database operation, live index enforcement, or real duplicate-key behavior was tested.
- No User or Ticket schema fields, endpoint paths, response shapes, or dependencies were changed in this follow-up. At that point Phase 4 remained unstarted; the user later completed independent verification as recorded below, and Phase 4 still awaits approval.

## 2026-12-20 — Phase 3 independent verification and closure

- The user independently executed the final checks in the VS Code terminal and reported: `npm test` — 15 tests, 15 passed, 0 failed, 0 skipped, duration `556.894417 ms`; JavaScript syntax checks — passed; `git check-ignore -v server/.env` — ignored by `.gitignore` line 2; and `git diff --check` — passed.
- These are user-reported independent verification results. They are distinct from the earlier Codex test run and the earlier test-run screenshot. No new screenshot for the exact `556.894417 ms` terminal output was supplied.
- The CodeZero Activity 2 review was performed by the user as a read-only security and code-quality review. CodeZero did not edit files or run tests. All 15 Activity 2 screenshot filenames referenced by `CODE0_USAGE.md` were checked and exist. The severity label for AUTH-14 is unreadable in the retained review screenshot and remains unasserted.
- **Phase 3 implementation: complete. Independent automated verification: complete.** Simulated HTTP tests use a fake in-memory User model and temporary loopback listeners; the E11000 case is simulated. Real MongoDB integration, CRUD, and live unique-index enforcement remain untested and pending a separately authorized disposable-database test.
- Phase 3 Git commit is **pending until the user executes it**. No commit or push was performed. Phase 4 has not started and remains on hold pending the user's approval.

### Phase 3 evidence files

The following existing screenshots are referenced using paths relative to `docs/`. The 10-test screenshot predates the security hardening. The 15-test screenshot shows an earlier local run and not the user's latest `556.894417 ms` run.

![Phase 3 implementation summary](screenshots/phase-3-implementation-summary.png)

![Phase 3 API and original test results](screenshots/phase-3-api-and-test-results.png)

![Earlier Phase 3 security test results](screenshots/phase-3-security-test-results.png)

![Phase 3 JavaScript syntax check](screenshots/phase-3-security-syntax-check.png)

![Phase 3 Git review and diff check](screenshots/phase-3-security-git-review.png)

## 2026-12-20 — Phase 4 ticket management API

- The user approved the Phase 4 status lifecycle after the project plan's missing transition graph was identified: `Open → In Progress → Resolved → Closed`; `Resolved → In Progress` is allowed; `Closed` is terminal. Status changes are admin-only. The four statuses already exist in the Ticket schema, so neither the Ticket nor User schema was changed.
- Added authenticated create, list, read, core-field update, assignment, comment, delete, and status endpoints. Employees are restricted to their own ticket list and details and may update their own core ticket fields only while `Open`. Admins can manage all tickets, assignments, status, and deletion.
- Added strict Zod validation for bodies, filters, sorting, pagination, and ObjectIds. Create and update schemas reject unknown fields. Search terms are escaped before building the MongoDB regex condition. Public response objects use explicit ticket/comment fields.
- Status transition writes use `findOneAndUpdate` with both `_id` and the status observed during validation. A competing change that invalidates that old state causes `409`; a concurrent update that already reached the requested status returns an idempotent no-op. Invalid enum values return `400`; unauthorized role updates return `403`; missing tickets return `404`.
- Final full `npm test` result: **34 tests, 34 passed, 0 failed, 0 skipped**, duration `593.804125 ms`. This preserves all 15 Phase 3 auth tests and includes 19 ticket operation/status tests. JavaScript syntax checks passed across `server/src` and `server/test`; `git diff --check` passed.
- Tests use an in-memory User/Ticket model double and temporary loopback HTTP listeners. Ticket CRUD and stale-writer behavior are simulated. The suite did not contact Atlas or test actual MongoDB CRUD, Mongoose driver behavior, live indexes, or database-level concurrent updates. No development database was read or modified.
- CodeZero Activity 3 has not been performed by Codex. Phase 4 is stopped at the user-led review checkpoint; Phase 5 has not started. No Phase 4 commit or push was created.
- The user subsequently created the Phase 3 authentication commit `4d39359 feat(auth): implement authentication, authorization and security hardening`; its history entry and the existing screenshot are present. No Phase 4 commit or push was created.

### Phase 3 commit evidence

The existing Phase 3 commit screenshot was found at `docs/screenshots/phase-3-git-commit.png` and is referenced with a path relative to this document.

![Phase 3 Git commit evidence](screenshots/phase-3-git-commit.png)

## 2026-12-21 — Phase 4 committed; Phase 5 frontend checkpoint

- The user reports Phase 4 was independently reviewed and committed as `982b3b3 feat(tickets): implement role-scoped ticket management and security hardening`. This is the current baseline before the Phase 5 files described here. No new commit or push was made.
- Added the standalone `client/` Vite/React application using React Router, Tailwind CSS 4, and Fetch. The default frontend API base is `http://localhost:5001/api`; Vite's development server listens on `127.0.0.1:5173`, and the UI should be opened through `http://localhost:5173` to match the backend's existing CORS origin.
- Added public login and employee registration, memory-only authentication state, protected and role-gated routes, employee/admin dashboards, profile display, searchable/filterable paginated ticket lists, ticket creation, permitted field editing, comments, and admin ticket assignment, deletion, and status controls. Existing backend endpoints, schemas, and response contracts were not modified.
- The ticket creation form is complete enough for the required CodeZero Activity 4 review but is not treated as finalized until the user performs that checkpoint. The form sends only `title`, `description`, `category`, and `priority`; backend-owned status and creator are not submitted. Client validation reflects the current backend title, description, category, priority, and password constraints. Backend validation remains authoritative.
- Token storage decision: JWT and user state remain in React memory only. This avoids persistence in localStorage/sessionStorage and means reload requires login again. It does not protect an active session from successful XSS. An HttpOnly cookie would require an API transport and CSRF design change and was not introduced.
- Admin assignment currently accepts an existing user ID because no user-directory endpoint exists. The profile page is read-only because no profile update endpoint exists. Frontend role checks only control navigation and presentation; the backend remains responsible for authorization.
- Frontend unit checks: `npm --prefix client test` — **11 passed, 0 failed, 0 skipped**. They exercise ticket/auth validation, invalid/valid role route decisions, and employee/admin navigation policy helpers used by the UI. They do not render React, mock API requests, or establish live HTTP integration.
- Frontend production build: `npm --prefix client run build` — **passed** with Vite 7.3.8; 125 modules transformed. JavaScript `.js` syntax checks under `client/src` passed. Vite's successful build parsed and transformed the JSX modules.
- Full repository test suite: `npm test` — **50 passed, 0 failed, 0 skipped** (39 existing backend tests plus 11 frontend unit tests). The first default-sandbox attempt failed because its temporary `127.0.0.1` test listeners were denied with `EPERM`; the requested suite was then rerun with loopback test access and passed. Existing 39 backend tests were preserved.
- The 39 backend tests use in-memory User/Ticket model doubles and temporary loopback listeners. They simulate API behavior, including database-model results; they do not contact MongoDB Atlas or verify real MongoDB CRUD, live index enforcement, or database concurrency. No live frontend-to-backend workflow or real MongoDB integration was performed in this task.
- Checked `docs/screenshots/phase-4-git-commit.png`; it does not exist in `docs/screenshots/`. No reference or evidence claim was added for that image.
- CodeZero Activity 4 was not performed by Codex. No Activity 4 result or screenshot is claimed. Work stops at the user-led, read-only review checkpoint for `client/src/components/TicketForm.jsx` and `client/src/utils/validation.js`; see `docs/CODE0_USAGE.md` for the prompt.
- Phase 5 is in progress, not complete. Phase 6 has not started. No deployment, commit, or push was performed.

## 2026-12-21 — Phase 5 CodeZero Activity 4 review and independent follow-up

- The user completed CodeZero Activity 4 as a read-only React ticket-form review. CodeZero did not edit files or run commands. Its supplied verdict was **PASS WITH RECOMMENDATIONS** with 11 findings (9 Low, 2 Medium, no High/Critical). Every finding is independently classified in `docs/CODE0_USAGE.md`. The five CodeZero screenshot files referenced there exist under `docs/screenshots/`; the Phase 5 dashboard and ticket-form screenshot files are also present.
- Review follow-up: `validateTicketInput` already trims title and description before checking bounds, and whitespace-only descriptions fail. The description textarea's `maxLength={5000}` counts raw browser input, which is a usability cap and not a validation/security bypass. Added a focused test for the trimmed 10/5000 boundaries and whitespace-only input.
- Added `runWithSubmissionLock` and a synchronous ref check to `TicketForm.jsx`. The existing disabled submit button and `finally` reset remain. Two helper tests show a second pending submission is ignored and the lock releases after rejection. The report's hanging-request concern is distinct: if an API promise never settles, the UI remains busy; no timeout/cancellation behavior was introduced. Tests do not render React or simulate a browser double-click.
- Confirmed the other review controls in source/tests: assignment is admin-only, validates ObjectId format, checks assignee existence, and returns 404 for a missing user; server-side strict Zod enum validation rejects invalid priorities with 400; role/ownership and conditional ticket writes remain backend-enforced; React renders text without `dangerouslySetInnerHTML`; generic 500 responses remain sanitized. No backend API or database schema changed.
- Added an isolated invalid-priority assertion to the existing ticket creation validation test: a valid ticket payload with only `priority: "Urgent"` changed returns HTTP 400. The backend implementation and API contract did not change; the full suite remains 53 tests.
- Reconciled the report versions: FORM-010 duplicates FORM-001; FORM-011 is inconsistent across versions (stale edit state in one, duplicate submission guard in the final report). Stale edit behavior is assessed with FORM-007/008; duplicate submission is assessed with FORM-002. The backend rejects stale employee edits, and the current form displays the API error, but it does not automatically refresh ticket details afterward.
- Live integration observations below are **reported by the developer from manual testing**, not independently repeated by Codex. Initially, `/api/health` returned 200/connected and CORS preflight returned 204, while registration returned 500 and temporary diagnostics showed MongoServerError code 8000. The Atlas database role was corrected from `readWrite@resolveitv` to `readWrite@resolveit`; because the original full error text was not captured, this is the likely cause, not a uniquely proven interpretation of code 8000. After correction, the developer reports duplicate registration 409, new registration success, invalid login 401, rate limit 429 with `Retry-After`, and successful login 200 with an employee JWT after the window expired.
- The developer also reports a frontend origin mismatch: visiting through `127.0.0.1` did not match the backend's configured `http://localhost:5173` CORS origin. Opening `http://localhost:5173` resolved the reported issue. CORS was not widened and no wildcard origin was added.
- The `server/src/middleware/errorHandler.js` diff contained only an accidental indentation change around the pre-existing fixed `console.error('Unhandled API error.')` call. That indentation was restored. No temporary database diagnostic logger remains; the generic server-error response and existing generic log are preserved. No error details, stack traces, credentials, or secrets were added to logs or responses.
- Fresh frontend tests: `npm --prefix client test` — **14 passed, 0 failed, 0 skipped**. Fresh full repository tests: `npm test` — **53 passed, 0 failed, 0 skipped** (39 backend simulated API tests plus 14 frontend helper tests). The first sandboxed root run was blocked by `EPERM` when backend test listeners tried to bind `127.0.0.1`; the successful rerun used permission for the isolated loopback listeners. No database access was made.
- `npm --prefix client run build` passed with Vite 7.3.8 (126 modules transformed). JavaScript syntax checks under `client/src` passed. Final repository-wide JavaScript syntax and `git diff --check` results are recorded below after the documentation edits. `npm --prefix server test` cannot run because there is no `server/package.json`; the root `npm test` script is the project's server-inclusive test command.
- Security checks: `git check-ignore -v server/.env` confirmed `.gitignore:2` ignores the path. `git ls-files server/.env` returned no tracked file. This checked Git metadata only; no `.env` or credential file was opened. No MongoDB Atlas connection, real database CRUD, live index enforcement, or real MongoDB integration test was performed in this follow-up.
- Final checks after the test and documentation edits: `find server/src server/test client/src -type f -name '*.js' -print0 | xargs -0 -n1 node --check` passed; `git diff --check` passed. `git status --short` showed the intended Phase 5 client, four updated docs, the focused ticket test, and supplied screenshots; `server/src/middleware/errorHandler.js` has no remaining diff. The ignored `server/.env` is absent from tracked files.
- Phase 5 is at the final verification checkpoint. The developer's manual live observations are recorded as such; fresh local tests/build checks are complete. The user still needs to complete any desired independent terminal/browser verification and explicitly approve before a commit or Phase 6. No commit, push, deployment, or Phase 6 work was done.

### Existing Phase 5 UI evidence

![Phase 5 employee dashboard](screenshots/phase-5-employee-dashboard.png)

![Phase 5 ticket form](screenshots/phase-5-ticket-form.png)

## 2026-12-21 — Phase 4 CodeZero Activity 3 validation and security follow-up

- The user completed CodeZero Activity 3 as a read-only review. CodeZero did not modify files or run commands. The complete original 16-finding review is preserved at `docs/reviews/CODE0_ACTIVITY_03_REVIEW.md`; its five supplied screenshots are referenced in `docs/CODE0_USAGE.md` using relative Markdown paths.
- Independently assessed each finding against the current ticket routes, controller, validation, middleware, and the existing 34-test suite. The reported High TICKET-04 did not identify an IDOR; ownership checks and cross-user tests already existed. TICKET-06's search injection concern was not reproduced: standard regex escaping, structured Mongoose query objects, a 100-character limit, and strict query validation were present. Much of TICKET-15's claimed missing coverage was already in the 34 tests.
- Reduced maximum list page from `10000` to `1000`; maximum `limit` remains `100`, so the maximum offset is `99,900`. Preserved standard regex escaping and offset pagination. No User/Ticket schema or API response contract was changed.
- Added five focused tests (updated the existing regex literal test): page boundary/over-limit and search-length/`$where` rejection; employee edit interleaved with admin status change; simultaneous valid status transitions; ticket/comment response allowlists; and generic unexpected-error responses. Existing tests already cover ownership, admin-only operations, mass assignment, invalid ObjectIds, invalid transitions, and stale conditional status writes.
- Verification: `npm test` passed **39 tests, 39 passed, 0 failed, 0 skipped**, duration `582.432042 ms` (34 earlier tests preserved plus five additions). The first sandbox attempt could not bind test listeners (`EPERM`); the successful run used local loopback access. The exact JavaScript syntax check command passed for all files under `server/src` and `server/test`. `git diff --check` passed after removing Markdown trailing whitespace.
- `git check-ignore -v server/.env` confirmed `.gitignore` line 2 ignores it; `git ls-files server/.env` returned no tracked file. A filename-only tracked/changed-file audit found no credential or secret files. No credential file contents were read, no Atlas connection was made, and no MongoDB data was accessed.
- The tests use in-memory User/Ticket model doubles and temporary loopback HTTP listeners. Conditional write and concurrent race cases are simulations; real MongoDB CRUD, live indexes, Mongoose driver behavior, and database-level concurrency remain untested.
- Phase 4 security review follow-up and documentation are complete. User independent verification and approval remain pending. Phase 5 has not started; no commit or push was made.

## 2026-12-21 — Phase 5 final documentation and pre-commit checkpoint

### Development-only administrator provisioning

No admin seed script exists and none was added in this checkpoint. Public signup always assigns `employee` and rejects a caller-supplied role. The controlled development procedure is: register a separate account normally; have an authorized MongoDB Atlas database administrator locate it in the `resolveit` users collection and update only `role` from `employee` to `admin`; sign out and sign in again; verify the administrator dashboard. Public role selection must remain disabled because otherwise an unauthenticated registrant could grant themselves administrator privileges. This app-level role is separate from the Atlas database user's least-privilege database-specific `readWrite@resolveit` permission. The full steps are documented in `docs/AUTHENTICATION.md`.

### Developer-reported manual verification

The developer reports having manually tested the employee experience and provisioned a separate administrator account through MongoDB Atlas. The outcomes below use only the itemized observations and screenshots supplied in this workspace. **Not Verified** means this record contains no outcome-specific evidence for that action; it does not claim the developer did not perform it. No manual failure is reported in the available evidence.

| Manual workflow/check | Status | Evidence and limit |
| --- | --- | --- |
| Employee registration | **Passed** | Developer reported a new registration succeeded after the Atlas database-role correction. The earlier report did not give its HTTP status. |
| Public registration assigns employee role | **Passed** | Developer reported successful login with an employee role after registering. The registration flow rejects role input by implementation; no separate live privilege-tampering attempt is evidenced here. |
| Duplicate email registration | **Passed** | Developer reported a duplicate registration returned HTTP 409 after the Atlas correction. |
| Employee login | **Passed** | Developer reported login returned HTTP 200 after the rate-limit window and identified the user as employee. |
| Attempt to submit a privileged role through public registration | **Not Verified** | The automated suite checks rejection of a client-supplied role, but no corresponding live/manual request result was supplied. |
| Incorrect-password login | **Passed** | Developer reported HTTP 401 for invalid login credentials. |
| Authentication rate limiting | **Passed** | Developer reported HTTP 429 with `Retry-After`, followed by successful login after the window expired. This is API behavior; a frontend-rendered 429 state was not separately evidenced. |
| Employee dashboard display | **Passed** | Supplied employee dashboard screenshot shows a signed-in employee and dashboard content. It establishes displayed state, not every dashboard action. |
| Separate administrator provisioning | **Passed** | Developer reports the separate account was provisioned through Atlas; supplied admin dashboard and ticket-queue screenshots show an authenticated Admin role. This is developer-reported manual provisioning, not a Codex database operation. |
| Administrator dashboard display | **Passed** | Supplied admin dashboard screenshot shows the Admin role and admin dashboard. |
| Responsive layout check | **Developer-reported passed; not independently verified** | The developer reports manually checking responsiveness. No per-viewport browser/version results or matching responsive screenshots were supplied for this final review. |
| Basic accessibility check | **Developer-reported passed; not independently verified** | The developer reports a basic manual accessibility check. No screen-reader session, audit output, or detailed checklist results were supplied; no automated accessibility audit is claimed. |
| Ticket creation and persisted result | **Not Verified** | The supplied ticket-form screenshot shows an empty form, not a submission or resulting ticket. No outcome-specific manual result was supplied. |
| Ticket editing | **Not Verified** | No edit interaction/result screenshot or itemized result was supplied. |
| Ticket comments | **Not Verified** | No comment interaction/result screenshot or itemized result was supplied. |
| Ticket search | **Not Verified** | Search control is visible in the admin queue screenshot; no query/result interaction was supplied. |
| Ticket filtering | **Not Verified** | Filter controls are visible in the admin queue screenshot; no applied filter/result was supplied. |
| Ticket pagination | **Not Verified** | The queue screenshot displays page `1 of 1`; no navigation across pages was evidenced. |
| Ticket assignment | **Not Verified** | No assignment interaction/result was supplied. |
| Ticket status transitions | **Not Verified** | No manual transition sequence/result was supplied. The approved lifecycle remains documented and covered by simulated automated tests. |
| Ticket deletion | **Not Verified** | No deletion interaction/result was supplied. |
| Manual role-based denial of unauthorized actions | **Not Verified** | Employee and admin role-specific dashboard screens are visible, but there is no evidenced attempt by an employee to invoke an admin-only action. |
| Rendered form validation | **Not Verified** | The screenshot shows the ticket form before submission with no validation result. Helper tests are automated and do not render React. |
| Duplicate-submit behavior in the browser | **Not Verified** | The in-flight lock has automated helper coverage; no manual browser double-submit result was supplied. |
| Local frontend origin/CORS | **Passed** | Developer reported that opening `http://localhost:5173` resolved the local origin mismatch; using `127.0.0.1` did not match the configured CORS origin. No wildcard CORS change was made. |

### Supplied Phase 5 UI evidence

The following four files exist in `docs/screenshots/`. These are developer-provided UI captures, separate from the CodeZero Activity 4 review evidence. Markdown paths are relative to this document.

![Phase 5 employee dashboard](screenshots/phase-5-employee-dashboard.png)

![Phase 5 administrator dashboard](screenshots/phase-5-admin-dashboard.png)

![Phase 5 administrator all-tickets queue](screenshots/phase-5-admin-all-tickets.png)

![Phase 5 ticket form before submission](screenshots/phase-5-ticket-form.png)

The screenshots verify the displayed UI state only. They do not establish successful ticket creation/edit/comment/search/filter/pagination/assignment/status/deletion interactions, form errors, or browser duplicate-submit behavior.

### Final automated and sensitive-file checks

Actual results from the final pre-commit command run:

- `npm --prefix client test` — **passed: 14 tests, 14 passed, 0 failed, 0 skipped** (74.203041 ms).
- `npm test` — the first default-sandbox attempt could not bind test-only `127.0.0.1` listeners (`EPERM`); rerun with loopback access **passed: 53 tests, 53 passed, 0 failed, 0 skipped** (560.4 ms). This is 39 backend tests using in-memory model doubles and loopback listeners, plus 14 frontend helper tests. It is not real MongoDB integration or React DOM/browser testing.
- `npm --prefix client run build` — **passed**, Vite 7.3.8 transformed 126 modules and built in 590 ms.
- `git diff --check` — **passed** with no output.
- `git check-ignore -v server/.env client/.env` — both paths are ignored by `.gitignore` line 2 (`.env`).
- `git ls-files server/.env client/.env` — no output; neither file is tracked.
- `git diff -- server/src/middleware/errorHandler.js` — empty; the file has no pending change.
- Temporary diagnostic scan of `server/src` found only the pre-existing fixed `console.error('Unhandled API error.')` line. No temporary MongoDB diagnostic logging, raw error details, stack trace, or secret logging remains.
- A repository Markdown-image audit checked **42 image references** in `README.md` and `docs/*.md`; all referenced image files exist.
- The status/candidate-file audit shows no `.env` file (only the safe, intentional template `client/.env.example`), node_modules, or generated `client/dist` directory in the candidate list. Those generated/dependency paths are ignored. No Atlas access occurred and no `.env` contents were opened.
- The path-by-path commit inventory below was compared with Git's current uncommitted non-ignored file list: **49 documented paths, 49 present, no mismatches**. No credential file, dependency directory, or generated build path is included.

### Recommended Phase 5 commit inventory

The following are the exact current uncommitted files recommended for the Phase 5 commit after approval:

```text
README.md
client/.env.example
client/index.html
client/package-lock.json
client/package.json
client/src/App.jsx
client/src/__tests__/access-policy.test.js
client/src/__tests__/navigation.test.js
client/src/__tests__/submission-lock.test.js
client/src/__tests__/validation.test.js
client/src/api/http.js
client/src/api/tickets.js
client/src/auth/AuthContext.jsx
client/src/auth/ProtectedRoute.jsx
client/src/auth/accessPolicy.js
client/src/components/Feedback.jsx
client/src/components/StatusBadge.jsx
client/src/components/TicketForm.jsx
client/src/components/TicketTable.jsx
client/src/layout/AppLayout.jsx
client/src/layout/navigation.js
client/src/main.jsx
client/src/pages/AccountPage.jsx
client/src/pages/AuthPages.jsx
client/src/pages/DashboardPage.jsx
client/src/pages/NotFoundPage.jsx
client/src/pages/TicketDetailsPage.jsx
client/src/pages/TicketFormPage.jsx
client/src/pages/TicketListPage.jsx
client/src/styles.css
client/src/utils/submissionLock.js
client/src/utils/validation.js
client/vite.config.js
docs/ARCHITECTURE.md
docs/AUTHENTICATION.md
docs/CODE0_USAGE.md
docs/DEVELOPMENT_LOG.md
docs/FRONTEND.md
docs/PROJECT_PLAN.md
docs/screenshots/code0-04-findings.png
docs/screenshots/code0-04-prioritized-recommendations.png
docs/screenshots/code0-04-prompt.png
docs/screenshots/code0-04-security-assessment.png
docs/screenshots/code0-04-verification-checklist.png
docs/screenshots/phase-5-admin-all-tickets.png
docs/screenshots/phase-5-admin-dashboard.png
docs/screenshots/phase-5-employee-dashboard.png
docs/screenshots/phase-5-ticket-form.png
server/test/ticket.test.js
```

**Phase 5 remains pending developer approval at the final pre-commit checkpoint.** No commit, push, Phase 6 work, deployment, or MongoDB Atlas connection was performed for this documentation/verification task.

## 2026-12-21 — Phase 5 commit verification and Phase 6.1 test preparation

### Baseline and scope

Verified the current `HEAD` is `8abea2` (`feat(frontend): add ResolveIT ticket management UI`). The worktree was clean before adding Phase 6.1 artifacts. This confirms the Phase 5 implementation commit is present and supersedes the older Phase 5 pre-commit status above. Phase 6.1 was limited to test planning and Postman preparation; no application source was changed.

Inspected the existing backend routes, validators, controllers, test suites, and frontend helper tests. The API surface used in the plan is `GET /api/health`; `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`; and authenticated ticket create/list/read/update/comment routes with admin-only assignment, status, and delete operations. Public registration creates employees only. Ticket lifecycle values are exactly `Open`, `In Progress`, `Resolved`, and `Closed`; `Resolved → In Progress` is allowed, `Closed` is terminal, and only admins can update status. Existing contracts are documented in the plan and collection; no API or schema change was made.

### Preparation artifacts

- `docs/TEST_PLAN.md` records objectives, test scope/strategy, API and integration approach, security/frontend/responsiveness/accessibility checks, environment, tools, entry/exit criteria, schedule, evidence, and limits.
- `docs/TEST_CASES.md` contains **99** detailed cases: Health 1, Authentication 18, Ticket Management 32, Ticket Lifecycle 10, Frontend 21, Security 17. Every case has ID, module, scenario, preconditions, test data, steps, expected and actual result, status, priority, and screenshot-evidence field. **67** are marked Passed solely from the matching historical automated/helper or developer-reported evidence recorded in the project; **32** are Not Executed. These are not 67 live Phase 6 tests, and there are no Phase 6 failures because Phase 6 live testing was not run. CORS remains Not Executed because the earlier developer report covered the configured localhost origin but not a disallowed-origin response.
- `docs/MANUAL_TESTING_GUIDE.md` gives safe target setup, Postman variable configuration, ordered API and browser workflow, outcome recording, cleanup constraints, and 14 exact screenshot capture instructions.
- `docs/postman/ResolveIT.postman_collection.json` contains nine requested folders and **69** requests. Each request carries its case ID, preconditions, expected HTTP status, auth requirement, data mutation note, and response test script. Current-status changes assert expected statuses. The final stale-state requests are sequential; they do not assert true simultaneous database concurrency. Cleanup is guarded by a current-run collection-variable allowlist and a nonempty admin token.
- `docs/postman/ResolveIT.postman_environment.json` defaults to backend `http://localhost:5001`, API prefix `/api`, and frontend `http://localhost:5173`. Credential, token, and ID fields are blank; `invalid_token` is the safe literal `not.a.jwt`. No real credentials were added.

### Actual checks

- JSON parse and custom structural validation passed: exact nine folder names, 69 requests, required request metadata/assertions, API origin and prefix, blank sensitive values, and sequential stale-state assertions.
- **170** Postman test/pre-request script lines parsed as JavaScript. No official Postman collection-schema validator was available or used; the result is a local structural check, not an official schema certification.
- `npm --prefix client test` — **passed: 14 tests, 14 passed, 0 failed, 0 skipped** (135.287417 ms). These are frontend helper tests, not rendered React or browser tests.
- `npm test` — the default sandbox run failed because backend test HTTP listeners on `127.0.0.1` were denied with `EPERM`. The authorized rerun with loopback access **passed: 53 tests, 53 passed, 0 failed, 0 skipped** (582.936291 ms). This includes 39 backend tests with in-memory model doubles and temporary loopback HTTP listeners plus 14 frontend helper tests. It is not MongoDB integration.
- `npm --prefix client run build` — **passed**, Vite transformed 126 modules and built in 974 ms.
- `git diff --check` — passed with no tracked whitespace errors; a separate scan also passed for trailing whitespace across all seven changed/added Phase 6.1 artifacts (the new files are untracked and therefore are not inspected by plain `git diff --check`).
- `git check-ignore -v server/.env client/.env` — both paths are ignored by `.gitignore` line 2. `git ls-files server/.env client/.env` returned no output; neither file is tracked. Their contents were not read.
- Final `git status --short` contained only `docs/DEVELOPMENT_LOG.md`, `docs/PROJECT_PLAN.md`, and the new Phase 6.1 documentation/Postman files. `git diff --name-only -- client server` returned no output; no application source is changed. No credentials, `.env` files, `node_modules`, or generated build output appear in the candidate list.

### Evidence and boundaries

The existing `docs/screenshots/` history was preserved. No `phase-6-*` screenshot exists or was created, and no missing image reference was added. The 14 suggested filenames/instructions are a capture checklist only. No Postman request, local backend integration, browser workflow, MongoDB/Atlas connection, or database write was performed. No account or ticket data was created or deleted. CodeZero was not run. The plan and guide distinguish historical model-double/helper results from future live API, browser, and MongoDB integration checks.

The Postman environment export must remain unpopulated in Git. Before any later live run, the developer must approve and privately verify a disposable local target; public employee registration creates persistent user records and there is no user-delete route. Run the rate-limit folder only after restarting the isolated backend, since the login limiter is process-local. Only session-tracked disposable tickets may be deleted. The stale contender Postman requests are sequential and cannot establish simultaneous database concurrency.

**Phase 6.1 preparation artifacts and baseline checks are complete. Phase 6.2 live integration testing is not started and requires explicit developer approval. No source changes, commit, push, Atlas access, or CodeZero activity occurred.**

## 2026-12-21 — Phase 6.2 Postman execution report and evidence review

### Developer-reported execution

The developer reports manual execution against the local development backend at `http://localhost:5001`, with these results: Health Check 1/1, Authentication 11/11, Employee Ticket Operations 10/10, Administrator Ticket Operations 7/7, Ticket Lifecycle 13/13, Input Validation 11/11, Authorization and Security 8/8, Rate Limiting 6/6, and Test Data Cleanup 2/2; **69/69 requests reported passed** in total. This is the developer's report. Codex did not rerun Postman, call the backend, or connect to MongoDB.

### Screenshot evidence review

Created [`docs/API_TEST_REPORT.md`](API_TEST_REPORT.md) with request-by-request collection IDs, expected codes, visible response codes, evidence links, and follow-up items. The screenshot directory contains 69 Phase 6 files: 68 request-result captures and one environment capture. All screenshot references in the report were checked against existing files. No byte-identical duplicate images were found. The `TC-AUTH-011` request (`GET /api/auth/me` without a token) has no matching screenshot; the existing no-token ticket-list capture is a different request.

The screenshots do not support an independently verified 69/69 result:

- The expired-token capture for `TC-AUTH-013` shows HTTP 200, while the collection expects 401.
- All three `TC-SEC-004` cross-employee read/edit/comment captures show 401 instead of the expected 403, so ownership denial was not demonstrated in those captures.
- `TC-SEC-007` oversized-search screenshot shows an unresolved `{{oversized_search}}` variable and a response about an input that is too small; it does not demonstrate the intended oversized-input case.
- Both `TC-TKT-031` cleanup captures show unresolved ticket-ID placeholders. The visible 200/body cannot establish that the target requests were actually sent with the tracked ticket IDs or that cleanup completed.
- The six rate-limit captures show five 401 statuses followed by 429. No screenshot shows the `Retry-After` header; the collection's 429 script asserts status and safe error body, not that header.
- The CORS capture shows 204, but the response headers needed to inspect the policy are not visible. Ticket stale contenders are sequential, not proof of simultaneous database concurrency.

The successful registration/login screenshots expose bearer JWTs and account data. Current-user and expired-token screenshots expose account identity/internal IDs. Ticket response captures show generated record IDs and test content. The environment-editor screenshot has blank credential fields and no visible plaintext database credential, but it includes account/workspace UI and unrelated private panel content. These images need redaction or exclusion before commit. The report names the directly identified sensitive files and records that no plaintext password or MongoDB URI was legible. No token or account values are reproduced here.

### Interpretation and limitations

The local collection environment template has blank credential, token, and ID values. The manual run is described as targeting the development backend; the supplied evidence does not establish the database identity or that it was isolated/disposable. A health response of 200 with `database: connected` proves only the connection state displayed at capture time. It does not establish CRUD testing, isolation, or live database concurrency. Existing automated tests remain model-double tests rather than real MongoDB integration tests.

The Phase 6.1 statements above that there were no live Phase 6 requests or screenshots describe the original preparation checkpoint. This entry supersedes them for current status while preserving that history. The developer's 69/69 report is recorded, but the supplied captures contain mismatches and incomplete evidence; see the report's follow-up list before calling all 69 requests verified. No source code or database was changed, and no screenshots were altered in this review.

## 2026-12-22 — Phase 6.3 corrective evidence review and documentation reconciliation

The developer reports completing corrective Postman testing. Codex performed a read-only review of the current Phase 6 screenshot files, the existing collection and its scripts, the blank Postman environment template, and the Phase 6 documentation. No live API requests were sent, MongoDB or Atlas was accessed, application source/Postman requests/screenshots were modified, and no test data was deleted.

The current screenshot directory contains 78 `phase-6*` files. Corrected evidence now shows `GET /api/auth/me` without a token returning 401 with a generic Bearer-token error (`phase-6-api-no-token.png`); each of the three cross-employee read/edit/comment requests returning 403 with a generic permission-denied body; and the rate limiter returning 429. The new oversized-search screenshot shows 400 with a validation body stating the search exceeds the 100-character maximum. A primary-user ticket read returns 200 with the existing edited title and an empty comments list; no before/after probe values are shown, so the no-mutation check is partial.

The following findings remain unresolved: `TC-AUTH-013` has no current expired-token screenshot (the previously cited `phase-6-api-expired-jwt.png` is absent; malformed-token evidence is not expiry evidence); both `TC-TKT-031` cleanup screenshots still show unresolved ID placeholders despite displaying 200 and “Ticket deleted”; and no screenshot shows the `Retry-After` header. The cleanup guard in the collection must remain intact. Neither screenshot response text nor an unresolved request URL proves that current-session allowlisted records were deleted. Exact oversized-search length is also not visible, although the response body confirms the over-limit validation path.

The original developer report of 69/69 remains recorded as reported, not independently verified as a corrected complete run. No confirmed application defect is established by the current evidence. The three corrected 403 results supersede the original 401 ownership captures for current evidence; the old reported expired-token 200 remains inconclusive because the token's validity/expiry provenance is not established. The evidence is not sufficient to certify all 69 requests as passed.

Security review: every current capture includes identifiable Postman account/workspace chrome. `phase-6-api-employee-login.png` and `phase-6-api-admin-login.png` visibly expose bearer JWTs; treat those values as exposed, do not reproduce them, and privately verify expiry or arrange authorized signing-key rotation if still usable. Current-user and second-user identity screenshots expose names/emails/internal IDs, and ticket response screenshots expose ticket/user IDs or test content. Exact filenames and handling are in `docs/API_TEST_REPORT.md`. No plaintext password, MongoDB URI, API key, or populated environment export was visible. `server/.env` and `client/.env` are ignored/not tracked; the repository contains only the Postman environment template with credential/token/ID fields blank and a fixed malformed-token fixture. This does not establish the contents of any private local environment.

Updated documentation: `docs/API_TEST_REPORT.md`, `docs/CORRECTIVE_TESTING_GUIDE.md`, `docs/PROJECT_PLAN.md`, `docs/MANUAL_TESTING_GUIDE.md`, `docs/TEST_PLAN.md`, `docs/TEST_CASES.md`, and `README.md`. Historical Phase 6.1/6.2 results remain labeled as historical or developer-reported. Documentation and repository consistency checks are recorded in the Phase 6.3 completion response; no automated application tests were run because this checkpoint was evidence/documentation only.

**Phase 6.3 review and documentation reconciliation: complete. Phase 6 evidence readiness: incomplete pending a genuine expired-token 401 capture, verified current-session allowlisted cleanup and post-delete absence, `Retry-After` header evidence, and redaction of sensitive screenshots before any commit. Phase 7 has not started.**

## 2026-12-22 — Phase 6.6 CodeZero Activity 5 review checkpoint

The developer reports that CodeZero Activity 5 completed with **PASS WITH RECOMMENDATIONS**. The original Activity 5 report, prompt, and screenshots were not supplied in this workspace during the documentation reconciliation, so this log records only the developer-provided verdict and does not invent CodeZero findings or evidence. The independent checks and the distinction between CodeZero and Codex work are recorded in `docs/CODE0_USAGE.md`.

## 2026-12-22 — Phase 6.7 independent verification series

The developer requested an independent source, security, frontend, and regression review of the CodeZero Activity 5 checkpoint. Phase 6.7.1 records the specific review findings and outcome below; the umbrella review did not authorize scope expansion or unrelated application changes.

## 2026-12-22 — Phase 6.7.1 application security and regression review

Codex independently reviewed the requested backend security controls, frontend behavior, CodeZero findings, and regression baseline. No confirmed authentication, authorization, ticket ownership, or lifecycle bypass was identified. The review confirmed employee comment authorization and clarified the frontend test count. A correctly signed expired-token rejection and overlong-search 400 response are covered by automated tests; no live MongoDB integration is established. Process-local rate limits, absence of early JWT revocation and user deletion, memory-only auth, a potentially never-settling request, lack of browser/component tests, lack of an automated accessibility audit, and evidence redaction gaps were retained as limitations or follow-up items rather than application defects.

The independent review identified one low-severity parser error mapping issue for a JSON request exceeding the configured 100 KB limit: the body-parser `entity.too.large` error was being returned as HTTP 500. This finding was assigned to Codex's targeted Phase 6.7.2 correction, not attributed to CodeZero. Phase 6.7.1 did not alter source, tests, documentation, screenshots, or data.

## 2026-12-22 — Phase 6.7.2 targeted HTTP 413 correction

With the user's approval for this specific correction, Codex added a focused automated regression and corrected centralized handling for the body parser's specific `entity.too.large` condition. Before correction, a valid JSON request larger than 100 KB returned HTTP 500 and was logged as an unhandled API error. After correction, the same class of request returns HTTP 413 with the generic response `{ "error": { "message": "Request body is too large." } }`. The existing 100 KB limit is unchanged; the response does not include request contents or parser internals. The regression confirms a submitted sentinel is not echoed and the fake registration model receives zero calls, so route business logic is not reached. The HTTP 413 is not logged through the generic unhandled-server-error path.

Actual targeted verification recorded at that checkpoint: `npm test` **54 passed, 0 failed, 0 skipped** (40 backend, 14 frontend); standalone frontend tests **14 passed, 0 failed, 0 skipped**; Vite production build passed; JavaScript syntax checks passed; and `git diff --check` passed. The tests use in-memory model doubles and temporary loopback listeners. They are not live MongoDB integration or real database concurrency tests. The developer-reported corrected Postman 69/69 total remains unverified as a full corrected run.

## Phase 6.8 — Documentation and submission preparation status

Application implementation and the targeted HTTP 413 regression are complete. Documentation now records the current automated baseline and keeps earlier 39/53 and other historical counts in their original context. Final submission preparation is still pending: genuine expired-token screenshot, `Retry-After` header evidence, guarded current-session ticket cleanup, remaining partial Postman evidence, screenshot redaction, and the final repository-wide sensitive-information audit. No claim that the repository is safe to push is made. No Phase 7 work, commit, push, deployment, or live database access is recorded for this checkpoint.

### Phase 6.8 documentation validation — 2026-12-22

- The repository-wide root test attempt in the restricted sandbox could not bind temporary `127.0.0.1` listeners (`EPERM`). The authorized loopback rerun passed **54/54** (40 backend, 14 frontend; 0 failed, 0 skipped; 596.950291 ms). This uses in-memory model doubles and loopback HTTP listeners; it is not a live MongoDB integration test.
- `npm --prefix client test` passed **14/14**, 0 failed, 0 skipped. `npm --prefix client run build` passed (Vite transformed 126 modules; 680 ms). `find server/src server/test client/src -type f -name '*.js' -print0 | xargs -0 -n1 node --check` passed without output.
- Both Postman JSON files parsed successfully. A Markdown link-target check covered 170 relative links across 14 Markdown files, including local heading anchors; all relative targets exist. No Mermaid renderer (`mmdc`) was available; the added architecture flowchart was inspected as a fenced Mermaid block, but it was not renderer-validated.
- `git diff --check` passed. No Postman collection, environment template, screenshot, source file, test, dependency, or database record was changed during the Phase 6.8 documentation pass. No `.env` contents were accessed. Existing untracked Phase 6 Postman/screenshot artifacts remain part of the pending evidence/security review and were not changed.
