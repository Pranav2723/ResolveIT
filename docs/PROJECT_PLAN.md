# ResolveIT Project Plan

## Goal

Build a maintainable MERN helpdesk application for employees to submit and track IT issues and administrators to manage the full ticket queue. The assessment prioritizes secure role-based access, usable ticket workflows, API tests, and clear documentation.

## Scope

- Employee registration (public registration always creates an employee), login, personal dashboard, ticket creation/editing while open, comments, search, and filters.
- Administrator login, global dashboard, ticket assignment and updates, comments, search, filters, and deletion.
- Ticket fields: unique identifier, title, description, category, priority, status, creator, assignee, comments, and timestamps.
- Responsive light dashboard with clear navigation, data summaries, charts, badges, loading/empty/error states, confirmations, and toast feedback.
- REST API with validation, JWT authentication, authorization, ownership checks, pagination, and centralized errors.

## Proposed Architecture

Use a root npm workspace with `client/` for Vite/React and `server/` for Express. The server will separate configuration, Mongoose models, controllers, routes, middleware, validators, and tests. The client will separate pages, shared components, API/auth helpers, and styles. MongoDB connection strings and JWT secrets remain environment-only; tests use a dedicated test database configuration.

## Delivery Phases

1. **Requirements and setup:** inspect the repository and runtime; record scope, assumptions, and phased plan. Done for this phase: repository inspection and runtime version check; no application code exists yet.
2. **Backend foundation and data model:** establish server structure/configuration and user/ticket schemas. Complete the user-led CodeZero Activity 1 review before Phase 3.
3. **Authentication and authorization:** registration/login, password hashing, JWT middleware, role access, and ownership helpers. Complete the user-led CodeZero Activity 2 review and independent verification; require user approval before Phase 4.
4. **Ticket APIs:** CRUD, assignment, comments, validation, search/filter/pagination. Pause for the Code0 validation review.
5. **React frontend:** app shell, authentication pages, dashboard, ticket list/details/form, profile, responsive feedback states. Pause for Code0 ticket-form review.
6. **Integration:** connect the React app to the API and exercise employee/admin workflows. Phase 5 delivered the client integration; Phase 6.2 Postman execution is developer-reported, and Phase 6.3 reconciles the corrective evidence in `docs/API_TEST_REPORT.md`.
7. **Testing and debugging:** expand coverage with the existing Node.js test runner; any real database integration must use a separately authorized disposable database. Pause for CodeZero test-case review, then independently inspect and verify.
8. **Documentation and GitHub preparation:** complete technical docs and usage instructions. No push or deployment without explicit approval.

## Decisions and Assumptions

The initial assumption that an administrator seed script would create admin accounts was superseded during implementation. No seed script was created; the current development-only provisioning procedure is documented in `docs/AUTHENTICATION.md`.

- Public signup cannot set a role. No administrator seed script exists; for development, an authorized database administrator may promote a separately registered account by changing only its role field. See `docs/AUTHENTICATION.md` for the controlled procedure.
- A ticket's public identifier will be distinct from MongoDB's internal `_id`.
- An employee may access only their own tickets; admins may access all tickets.
- Employees may edit only tickets they created while those tickets remain Open. Admins control assignment and workflow status.
- The application is configured for MongoDB Atlas using a secret URI in `server/.env`. Database integration tests must use a separate test database; authentication route tests may use isolated in-memory repository doubles where database behavior is not under test.
- The repository was empty at kickoff, so there are no existing conventions or implementation to preserve.
- The requested document name is `docs/CODE0_USAGE.md` (with a zero); it will explicitly distinguish user-performed Code0 work from agent work.

## Phase 6.2 API Testing and Evidence Review — 2026-12-21

The developer reports a manual run of all nine Postman folders and **69/69 requests passed** against the local development backend on port `5001`. This is the developer's report, not a Codex-run API test. The prepared collection, environment template, screenshots, case catalog, and guide are reviewed in [`docs/API_TEST_REPORT.md`](API_TEST_REPORT.md).

The screenshot inventory contains 69 Phase 6 files: 68 request-result captures and one environment capture. Review found a 200 response in the expired-token case where 401 is expected; three cross-employee requests show 401 instead of 403; the oversized-search variable is unresolved and the visible response concerns too-small input; and both cleanup captures show unresolved ticket-ID variables. There is no dedicated screenshot for the no-token `/auth/me` request and none for the `Retry-After` header. No byte-identical screenshot duplicates were found. JWT-bearing screenshots and images with account/record data require redaction before commit.

Accordingly, **Phase 6.2 has developer-reported execution evidence, but the reported 69/69 is not independently confirmed by the supplied screenshots**. Database isolation and real MongoDB CRUD are not established. The lifecycle stale contenders are sequential and do not establish simultaneous MongoDB concurrency. Follow-up evidence and redaction items are listed in the report. No application code, database, or Postman execution was changed or accessed during this evidence review.

The earlier Phase 6.1 statements that manual testing and Phase 6 screenshots had not yet occurred describe the state at that historical checkpoint. This Phase 6.2 section supersedes those statements for current status while preserving the original preparation history.

## Phase 6.3 Final Corrective Evidence Review — 2026-12-22

The developer reports completing corrective Postman testing. The current screenshot inventory contains 78 Phase 6 files. Read-only evidence review verified `TC-AUTH-011` missing-token HTTP 401; all three `TC-SEC-004` ownership denial responses at HTTP 403; and the `TC-AUTH-014`/`TC-SEC-011` rate-limit HTTP 429. The corrected `TC-SEC-007` screenshot shows HTTP 400 with the over-100-character validation message, though the exact input length is not visible. The primary-ticket follow-up shows the existing title and an empty comments list but does not show a before/after probe comparison.

`TC-AUTH-013` remains unverified: the previously cited expired-token image is absent, and malformed-token evidence is not evidence of expiry. Both `TC-TKT-031` cleanup results remain unverified because the request URLs still display unresolved ID variables; the current-session allowlist guard must not be bypassed. The `Retry-After` header remains unverified because no response-header screenshot exists and the collection does not assert the header. The developer's original 69/69 result remains developer-reported and is not independently certified as a corrected full-suite result. See the current table in `docs/API_TEST_REPORT.md`.

No confirmed application defect was established by this review. The development database identity/isolation and live MongoDB CRUD remain unverified. All current screenshots need account/workspace chrome redaction; the login screenshots also contain exposed JWTs, and the identity/ticket response screenshots contain user or record data. `server/.env`, `client/.env`, and populated Postman environment files must remain untracked; only the blank Postman template is in the workspace. Phase 6.3 evidence reconciliation is complete, but the Phase 6 evidence checkpoint remains **not fully ready to certify** until the expired-token case, guarded cleanup results, and `Retry-After` evidence are resolved. No application source, Postman collection, or screenshot was modified.

## Environment Snapshot (2026-12-20)

- Workspace: `/Users/pranavmhaske/Desktop/ResolveIT`
- Git branch: `main`; repository has no commits yet and no tracked application files.
- Node.js: `v23.11.1`
- npm: `11.12.1`
- At the initial Phase 1 snapshot, no dependency installation or database connection had been attempted.

## Phase 1 Completion

The project plan and factual development log are in place. The initial workspace was empty, so Phase 2 started only after the user's approval.

## Phase 2 Status

The Express/Mongoose foundation, environment example, ignore rules, User and Ticket models, health route, centralized error handling, and environment validation are implemented. The user completed CodeZero Activity 1 and accepted documentation-only changes to the Ticket model; fields, validation, defaults, enums, timestamps, and index declarations were preserved. The user reported a temporary Atlas connection failure, updated the Atlas IP Access List, and restored connectivity. Manual verification started Express on port `5001`; `GET /api/health` returned HTTP `200` with `status: ok` and `database: connected`. Independent syntax and no-database model validation checks passed. `server/.env` is Git-ignored. No MongoDB CRUD operations or duplicate-key enforcement were tested. Phase 2 is complete.

## Phase 3 Status — Complete; Phase 4 Awaits Approval

Authentication and authorization are implemented around the existing User model. Public signup creates only employee accounts, bcryptjs hashes passwords, expiring JWTs are configurable, and Bearer, role, and ownership middleware are available. Strict input validation, login/registration IP limits, temporary normalized per-email failed-login throttling, safe duplicate-email handling, and public response allowlisting are in place. Express proxy trust is disabled by default. Production deployments must configure only their verified proxy chain. No User or Ticket schema fields were changed.

The user completed CodeZero Activity 2 independently in VS Code as a read-only review; CodeZero did not modify files or execute tests. The 16-finding record, visible severity labels (with AUTH-14's unreadable label explicitly noted), decisions, and user-provided screenshots are in `docs/CODE0_USAGE.md`. The follow-up implemented AUTH-03, AUTH-04, AUTH-05, and AUTH-09 and added the AUTH-15 JWT security tests. AUTH-06, AUTH-07, AUTH-10, AUTH-13, and AUTH-14 remain deferred; the other controls were retained.

The user's independent verification is recorded in `docs/DEVELOPMENT_LOG.md`: `npm test` reported 15 tests, 15 passed, 0 failed, 0 skipped in `556.894417 ms`; JavaScript syntax checks passed; `server/.env` was confirmed ignored by `.gitignore` line 2; and `git diff --check` passed. This is the user's reported run, distinct from earlier test output in the saved screenshots. Tests use a fake in-memory User model and temporary loopback HTTP listeners; E11000 is simulated. No Atlas connection, CRUD, live duplicate-index enforcement, or real database integration was tested. Per-account and IP limiting use process-local state and are not coordinated across instances. See `docs/AUTHENTICATION.md` and `docs/CODE0_USAGE.md` for remaining limits.

**Phase 3 implementation: complete. Independent automated verification: complete. Phase 3 Git commit: complete (`4d39359 feat(auth): implement authentication, authorization and security hardening`).** At the original Phase 3 checkpoint, Phase 4 had not started. The user subsequently approved Phase 4; its implementation and verification are recorded below.

## Phase 4 Status — Implementation, review follow-up, and automated verification complete

The authenticated ticket API is implemented under `/api/tickets`. Employees create tickets and can list, read, comment on, and edit core fields of their own tickets while status is `Open`. Administrators can list/read all tickets, edit core fields, assign or clear assignees, update status, comment, and delete tickets. List access is scoped in the database query for employees. All request bodies, query parameters, and MongoDB ObjectIds are validated; request field allowlists and escaped search text prevent mass assignment and query injection.

The approved lifecycle is `Open → In Progress → Resolved → Closed`, with `Resolved → In Progress` permitted when work resumes. `Closed` is terminal. Only admins may update status; a same-status request returns an idempotent `200` no-op. Invalid values return `400`, invalid transitions return `409`, unauthorized status changes return `403`, and missing tickets return `404`. Status writes use a conditional MongoDB update matching both `_id` and the previously checked status; stale competing updates return `409`. The existing Ticket schema already supports these statuses and was not changed.

The user-approved lifecycle and complete endpoint contract are documented in `docs/TICKET_API.md`. After CodeZero Activity 3, independent validation confirmed the existing protections and reduced maximum page from `10000` to `1000`, retaining maximum limit `100` (maximum offset `99,900`). The existing safe regex escaping remains; search is capped at 100 characters. Added five focused tests for the page/search boundaries, employee edit/status race, simultaneous status transitions, public response allowlists, and generic internal errors. The suite now contains 39 tests (34 existing plus five added); the expanded run passed **39 tests, 39 passed, 0 failed, 0 skipped**. JavaScript syntax checks and `git diff --check` passed.

Tests use in-memory model doubles and temporary loopback HTTP listeners. The concurrent status and employee edit/status cases are deterministic simulations of conditional-write interleavings, not real database concurrency. Tests do not access Atlas or verify real MongoDB CRUD, driver behavior, live indexes, or database-level concurrency. CodeZero Activity 3 was performed by the user as an independent read-only review; Codex then assessed the findings and implemented only justified follow-ups. The original review and all five supplied screenshots are recorded in `docs/CODE0_USAGE.md`.

**Phase 4 implementation, security review follow-up, documentation, and automated verification: complete. User's independent verification and approval of this follow-up: pending. Phase 5 has not started and requires separate user approval.** No commit or push was created.

## 2026-12-21 — Phase 4 commit and Phase 5 checkpoint

The user reports Phase 4 was independently reviewed and committed as `982b3b3 feat(tickets): implement role-scoped ticket management and security hardening`. This supersedes the earlier Phase 4 pre-commit checkpoint above. Phase 4 remains complete; its recorded test results and simulated-database limitations are unchanged.

At this Phase 5 checkpoint, Phase 5 was authorized and in progress. The implementation provided the React/Vite application shell, employee/admin routes and navigation, authentication forms and in-memory auth state, dashboards, ticket search/filter/pagination, ticket creation, permitted ticket edits, comments, and administrator assignment/deletion/status controls. The create form was prepared for the user-led, read-only CodeZero Activity 4 review. The statement that Phase 6 had not started describes this earlier checkpoint; subsequent Phase 6.1–6.3 progress is recorded below.

The delivery-phase list's Phase 6 “Integration” means the later end-to-end integration verification and workflow hardening. Phase 5 already consumes the existing API for its requested screens and actions; backend routes, response shapes, and schemas are unchanged. The profile view is read-only because the current API exposes no profile update endpoint. Admin assignment accepts an existing user ID because the current API has no user-directory endpoint.

The React client lives in `client/` and can be run independently from the backend. Its frontend tests use Node's built-in test runner and exercise the validation and role-policy helpers used by the UI. The repository-wide test command also discovers those tests. No React DOM test harness or frontend live API test is included at this checkpoint.

## 2026-12-21 — Phase 5 Activity 4 follow-up and final verification checkpoint

The user completed CodeZero Activity 4 as a read-only review; its verdict was PASS WITH RECOMMENDATIONS. Findings FORM-001 through FORM-011, source evidence, decisions, report-version inconsistency, and all five screenshot references are documented in `docs/CODE0_USAGE.md`. The code follow-up was a synchronous in-flight submission lock in the shared ticket form, with focused lock/boundary tests, and an isolated backend invalid-priority assertion. No backend implementation, API contract, or database schema changed.

Fresh results: frontend tests passed **14/14**; the repository root test suite passed **53/53** (39 backend tests using in-memory model doubles and loopback listeners, plus 14 frontend helper tests); and the frontend production build passed. These are simulated API/helper tests, not real MongoDB integration or React DOM/browser tests. The server-specific command `npm --prefix server test` is unavailable because the repository has no `server/package.json`; use `npm test` at the repository root for backend and frontend tests.

The developer-reported manual registration/login, Atlas permission, CORS-origin, and authentication rate-limit observations are recorded in `docs/DEVELOPMENT_LOG.md` and are not represented as Codex-run live tests. No Atlas connection or database write was performed in this follow-up. The CodeZero review does not establish production readiness. Phase 5 remains at the final checkpoint pending the user's independent verification and explicit approval; no commit, push, deployment, or Phase 6 work has occurred.

## 2026-12-21 — Phase 5 final documentation and pre-commit verification

The user reports that CodeZero Activity 4 and independent Codex verification are complete, and that a developer performed manual employee testing and provisioned a separate administrator account through MongoDB Atlas. The evidence available in this workspace supports the specific API observations and UI states itemized in `docs/DEVELOPMENT_LOG.md`; it does not include outcome-by-outcome records for every ticket interaction. Those unsubstantiated manual items are marked **Not Verified**, not inferred from a dashboard or form screenshot.

The documented development-only admin procedure registers a separate account through public signup (employee role), has an authorized Atlas database administrator update only `role` from `employee` to `admin`, then signs out/in and verifies the admin dashboard. No seed script or authentication behavior was added. The Atlas application database user is documented with database-specific `readWrite` on `resolveit`; this is distinct from the application admin role. The frontend URL is `http://localhost:5173`, API/backend port is `5001`, and JWT state is memory-only.

The final command results, sensitive-file checks, screenshot inventory, and recommended Phase 5 commit file list are recorded in `docs/DEVELOPMENT_LOG.md`. Phase 5 remains pending developer approval at the pre-commit checkpoint. No commit, push, or Phase 6 work has occurred.

## 2026-12-21 — Phase 5 commit verified; Phase 6.1 test preparation

The previous Phase 5 pre-commit entry is historical. The current repository is at `8abea2` (`feat(frontend): add ResolveIT ticket management UI`), and it was clean before Phase 6.1 planning artifacts were added. Phase 5 is therefore committed; this does not start or complete Phase 6 integration.

Phase 6.1 prepares test documentation and a Postman collection/environment only. The actual additions are `docs/TEST_PLAN.md`, `docs/TEST_CASES.md`, `docs/MANUAL_TESTING_GUIDE.md`, `docs/postman/ResolveIT.postman_collection.json`, and `docs/postman/ResolveIT.postman_environment.json`. The case catalog contains 99 cases across health (1), authentication (18), ticket management (32), lifecycle (10), frontend (21), and security (17). Its **Passed** statuses refer only to previously recorded automated/helper or developer-reported evidence; 32 cases remain Not Executed for Phase 6.1, and no live Postman or browser result is claimed.

At the end of Phase 6.1 preparation, the collection targeted `http://localhost:5001/api`, had nine ordered folders and 69 requests, included response assertions, and guarded cleanup so it could delete only tickets created and tracked in its current collection run. The environment template left credential, token, and ID values blank apart from its fixed malformed-token fixture. Stale status checks were sequential Postman requests and did not claim real concurrent database behavior. The manual guide required an approved disposable local target, directed rate limiting to run after an isolated backend restart, and identified 14 screenshot capture instructions. No screenshots existed at that Phase 6.1 checkpoint; the later Phase 6.2 and 6.3 sections below supersede that historical state.

Phase 6.1 preparation verification: JSON parsing and custom structural checks passed (nine folders, 69 requests, required request metadata/assertions, safe environment defaults); 170 Postman script lines parsed as JavaScript. No official Postman schema validator was available/used, so this is not reported as official schema validation. Frontend tests passed **14/14**. The first sandboxed `npm test` attempt failed because test-only loopback listeners were denied with `EPERM`; the permitted rerun passed **53/53** (39 backend model-double/HTTP tests plus 14 frontend helper tests). `npm --prefix client run build` passed, transforming 126 modules in 974 ms. These checks do not exercise MongoDB or React DOM/browser integration.

Phase 6.1 stops before live Postman/API requests, browser workflows, MongoDB/Atlas access, test data writes, CodeZero review, and Phase 6.2. Wait for explicit developer approval before live integration testing.

## Current project status — Phase 6.8

**Application development is complete. Final submission preparation remains pending.** The latest verified automated baseline is 40 backend plus 14 frontend helper tests (**54 passed, 0 failed, 0 skipped**), a successful production build, and passed JavaScript syntax checks. Phase 6.7.2 corrected the specific oversized-JSON parser error to return HTTP 413 while retaining the 100 KB limit and added a passing regression test. Backend tests use model doubles and local HTTP listeners; frontend tests do not render React components. No live MongoDB integration is claimed.

The Phase 6.2 developer-reported 69/69 Postman total is not independently verified as a corrected full run. The Phase 6.3 screenshot review still leaves a genuine expired-token response, `Retry-After` header, guarded current-session cleanup, some partial evidence, screenshot redaction, and a final sensitive-information audit pending. Do not certify the repository safe to push until those submission checks are resolved.

## Phase 6.6 — CodeZero Activity 5 checkpoint

The user reports CodeZero Activity 5 returned **PASS WITH RECOMMENDATIONS**. The original report, prompt, and Activity 5 screenshots were not available in this documentation workspace; no detailed CodeZero finding or evidence is reconstructed. `docs/CODE0_USAGE.md` labels CodeZero's reported verdict separately from Codex's independent assessments.

## Phase 6.7 — Independent verification series

Phase 6.7 was the independent security and quality review of the reported CodeZero Activity 5 outcome. The detailed verification is recorded under Phase 6.7.1 below and in `docs/CODE0_USAGE.md`.

## Phase 6.7.1 — Application security and regression review

Codex reviewed the listed authentication, authorization, ownership, lifecycle, frontend, test-count, and evidence concerns. No confirmed authentication, authorization, ownership, or lifecycle bypass was identified. The employee comment authorization contract was verified; 401 authentication failures were not counted as ownership passes. The frontend helper suite contains 14 test definitions, and the root suite contains 54 tests after the new backend regression. A validly signed expired JWT and 101-character search are covered by automated tests. Process-local rate limiting, no early JWT revocation, memory-only session behavior, no user-delete API, simulated database concurrency, missing browser/component tests, lack of automated accessibility audit, and screenshot/evidence issues remain limitations or submission follow-ups. See `docs/CODE0_USAGE.md` for the topic-by-topic assessment.

## Phase 6.7.2 — Minimal API error correction

The oversized JSON finding was reproduced before change: a valid body beyond the Express 100 KB parser limit returned HTTP 500. Codex corrected only the centralized handling for the specific `entity.too.large` parser error to HTTP 413 and added a test through `createApp`. The test verifies the safe generic error response, no body echo, and zero fake User-model operations. The body limit and unrelated API behavior were preserved. The full root suite passed 54/54; the frontend suite passed 14/14; production build, syntax checks, and whitespace validation passed. This did not use Postman, Atlas, or a live database.

## Phase 6.8 — Final documentation and submission checklist

This checkpoint updates the reviewer-facing setup, architecture, API, testing, CodeZero, development-log, and project-plan material. Submission evidence gaps remain pending: genuine expired JWT screenshot, `Retry-After` response header capture, guarded current-session cleanup proof, remaining partial Postman evidence, redaction of Phase 6 screenshots, and a final repository-wide sensitive-information review. Application work remains frozen unless a genuine submission-blocking defect is discovered. Phase 7 has not started; no commit, push, or deployment is authorized by this plan.
