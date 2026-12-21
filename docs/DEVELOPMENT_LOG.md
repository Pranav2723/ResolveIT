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

## 2026-12-21 — Phase 4 CodeZero Activity 3 validation and security follow-up

- The user completed CodeZero Activity 3 as a read-only review. CodeZero did not modify files or run commands. The complete original 16-finding review is preserved at `docs/reviews/CODE0_ACTIVITY_03_REVIEW.md`; its five supplied screenshots are referenced in `docs/CODE0_USAGE.md` using relative Markdown paths.
- Independently assessed each finding against the current ticket routes, controller, validation, middleware, and the existing 34-test suite. The reported High TICKET-04 did not identify an IDOR; ownership checks and cross-user tests already existed. TICKET-06's search injection concern was not reproduced: standard regex escaping, structured Mongoose query objects, a 100-character limit, and strict query validation were present. Much of TICKET-15's claimed missing coverage was already in the 34 tests.
- Reduced maximum list page from `10000` to `1000`; maximum `limit` remains `100`, so the maximum offset is `99,900`. Preserved standard regex escaping and offset pagination. No User/Ticket schema or API response contract was changed.
- Added five focused tests (updated the existing regex literal test): page boundary/over-limit and search-length/`$where` rejection; employee edit interleaved with admin status change; simultaneous valid status transitions; ticket/comment response allowlists; and generic unexpected-error responses. Existing tests already cover ownership, admin-only operations, mass assignment, invalid ObjectIds, invalid transitions, and stale conditional status writes.
- Verification: `npm test` passed **39 tests, 39 passed, 0 failed, 0 skipped**, duration `582.432042 ms` (34 earlier tests preserved plus five additions). The first sandbox attempt could not bind test listeners (`EPERM`); the successful run used local loopback access. The exact JavaScript syntax check command passed for all files under `server/src` and `server/test`. `git diff --check` passed after removing Markdown trailing whitespace.
- `git check-ignore -v server/.env` confirmed `.gitignore` line 2 ignores it; `git ls-files server/.env` returned no tracked file. A filename-only tracked/changed-file audit found no credential or secret files. No credential file contents were read, no Atlas connection was made, and no MongoDB data was accessed.
- The tests use in-memory User/Ticket model doubles and temporary loopback HTTP listeners. Conditional write and concurrent race cases are simulations; real MongoDB CRUD, live indexes, Mongoose driver behavior, and database-level concurrency remain untested.
- Phase 4 security review follow-up and documentation are complete. User independent verification and approval remain pending. Phase 5 has not started; no commit or push was made.
