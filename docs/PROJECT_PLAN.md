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
6. **Integration:** connect the React app to the API and exercise employee/admin workflows.
7. **Testing and debugging:** expand coverage with the existing Node.js test runner; any real database integration must use a separately authorized disposable database. Pause for CodeZero test-case review, then independently inspect and verify.
8. **Documentation and GitHub preparation:** complete technical docs and usage instructions. No push or deployment without explicit approval.

## Decisions and Assumptions

- Public signup cannot set a role; administrator accounts are created by a seed script.
- A ticket's public identifier will be distinct from MongoDB's internal `_id`.
- An employee may access only their own tickets; admins may access all tickets.
- Employees may edit only tickets they created while those tickets remain Open. Admins control assignment and workflow status.
- The application is configured for MongoDB Atlas using a secret URI in `server/.env`. Database integration tests must use a separate test database; authentication route tests may use isolated in-memory repository doubles where database behavior is not under test.
- The repository was empty at kickoff, so there are no existing conventions or implementation to preserve.
- The requested document name is `docs/CODE0_USAGE.md` (with a zero); it will explicitly distinguish user-performed Code0 work from agent work.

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
