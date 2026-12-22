# ResolveIT Test Plan — Phase 6.1

- **Project:** ResolveIT — IT Helpdesk Ticket Management System
- **Assessment:** Software Developer Intern — Frigga Cloud
- **Phase:** 6.1, test planning and Postman preparation
- **Preparation checkpoint:** 21 December 2026
- **Application baseline:** Phase 5 commit `8abea2` (`feat(frontend): add ResolveIT ticket management UI`)

## 1. Introduction

This plan defines how to verify the ResolveIT MERN application after its committed Phase 5 frontend. It covers the Express/Mongoose API, the React/Vite client, role and ownership controls, ticket workflow, and practical test evidence. Phase 6.1 prepares cases and Postman artifacts only. No live Postman request or manual browser test is claimed in this preparation checkpoint.

## 2. Testing objectives

- Confirm employee and administrator workflows against the actual API contract.
- Verify authentication, role checks, ticket ownership, validation, and safe response shapes.
- Exercise the approved lifecycle exactly as implemented: `Open → In Progress → Resolved → Closed`, with `Resolved → In Progress`; `Closed` is terminal. A request for the current status is an idempotent `200` no-op. Only admins can change status.
- Verify the React UI provides role-aware navigation and useful form/feedback behavior while treating the backend as the security boundary.
- Record test outcomes and screenshot evidence without treating planned or simulated tests as live integration.
- Keep all future live tests on an authorized local/disposable environment and clean only disposable tickets created during that test session.

## 3. Testing scope

**In scope:** public registration/login/current-user API; ticket create/list/read/update/comment/assignment/status/delete API; request validation; role and ownership authorization; lifecycle and stale writes; frontend auth state, route/navigation helpers, forms, feedback, and responsive/accessibility review; dependency and sensitive-file checks; regression of existing automated suites.

**Out of scope in Phase 6.1:** application feature changes, schema/API changes, Atlas access, live API requests, production testing, deployments, database CRUD/integration verification, and Code0 review. The Postman collection is prepared but must not be executed during this checkpoint.

## 4. Testing strategy

1. Inspect the committed routes, controllers, models, validators, middleware, UI, and tests first.
2. Run existing deterministic tests and production build as the baseline. Existing backend tests use in-memory User/Ticket model doubles and temporary loopback HTTP listeners; frontend tests exercise pure helpers, not rendered components or HTTP.
3. Use the Postman collection later against a developer-authorized disposable local database/environment. Keep credentials in a local, untracked Postman environment. The collection does not contain real credentials.
4. Perform browser workflows later using disposable accounts/tickets, comparing UI output with API authorization and lifecycle rules.
5. Record each case as Passed, Failed, Blocked, or Not Executed with actual evidence. Never convert a planned case into a pass based on source inspection alone.
6. Run authentication rate-limit requests last, after restarting the isolated backend so its process-local limiter is fresh; execute only the rate-limit folder after restart.

## 5. Functional testing

Verify registration/login and role-specific entry; employee dashboard and own-ticket flow; admin dashboard and global queue; ticket creation/defaults; permitted edit/comment operations; search, filters, pagination; admin assignment/clear/delete; status transitions; and loading, empty, success, and error feedback. The UI screenshots supplied in Phase 5 establish displayed dashboard/form states only. They do not prove ticket interaction outcomes.

## 6. API testing

Use `docs/postman/ResolveIT.postman_collection.json` with `docs/postman/ResolveIT.postman_environment.json`. The API base is `http://localhost:5001` and the prefix is `/api`, assembled once as `{{base_url}}{{api_prefix}}`. Request descriptions carry their related test case IDs, preconditions, expected status, and whether they mutate data. Tests assert HTTP status, response shape, and selected response fields. All requests remain unexecuted in Phase 6.1.

Supported endpoint paths inspected in source:

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id`
- `POST /api/tickets/:id/comments`, `PATCH /api/tickets/:id/assignment`, `PATCH /api/tickets/:id/status`, `DELETE /api/tickets/:id`

There is no backend logout, user-list, profile-update, or admin-registration endpoint. Logout is a client memory clear. The collection does not invent requests for unsupported routes.

## 7. Integration testing

Future integration testing requires a separately authorized disposable database. Before starting the backend, the developer must verify the target locally without sharing or asking Codex to inspect secret configuration. Do not point this test plan at the development Atlas database unless separately approved. A health response of `200` and `database: connected` confirms the current process sees a database connection; it does not prove every CRUD/index/concurrency scenario. Existing automated model-double tests are not MongoDB integration tests.

## 8. Security testing

Limit all future checks to the authorized development application and disposable test data. Verify missing/invalid/expired JWT handling, employee/admin route controls, IDOR/ownership denial, public role rejection, strict request allowlists, NoSQL operator rejection, safe output fields, generic errors, CORS origin behavior, process-local rate limits, and Git secret-file protection. Do not attempt destructive, availability-impacting, or third-party tests. Stored/reflected XSS and dependency vulnerability testing remain unverified; do not claim a clean security assessment based on source inspection or the present unit suite.

## 9. Frontend testing

The current 14 tests cover validation, route decision helpers, role navigation, and the submission lock. They do not render React, mock HTTP, or run a browser. Later manual checks should cover login/registration, dashboard and ticket flows, 400/401/403/404/409/429 and network failure feedback, expired-session behavior, stale edit UX, and submission locking. Frontend route gates are presentation only; backend middleware is authoritative.

## 10. Responsiveness testing

Later, inspect the UI at representative mobile (about 390×844 CSS px), tablet (about 768×1024), and desktop (about 1440×900) viewport sizes using browser responsive tools. Check sidebar navigation, tables/cards, form controls, overflow, touch target usability, and readable status/error feedback. Record browser/device and viewport. No viewport testing has been performed for Phase 6.1.

## 11. Accessibility testing

Later use keyboard-only navigation and browser accessibility inspection. Check visible focus, logical tab order, labels and field errors, button names, dialog/confirmation behavior, status announcements, contrast, and zoom/reflow. Automated helper tests and source inspection do not establish WCAG conformance or a screen-reader result. No accessibility audit is claimed.

## 12. Regression testing

Baseline commands:

```sh
npm --prefix client test
npm test
npm --prefix client run build
git diff --check
```

Expected based on the committed Phase 5 baseline: 14 frontend tests, 53 root tests (39 backend plus 14 frontend), and a successful Vite build. The backend suite may require permission for temporary `127.0.0.1` listeners in a restricted sandbox. Report a blocked first attempt and the permitted rerun separately. Do not connect to MongoDB for these suites.

## 13. Testing environment

- Backend: `http://localhost:5001`
- Frontend: `http://localhost:5173`
- API prefix: `/api`
- Tools: Node test runner, npm, Vite build, Git checks, Postman, browser responsive/accessibility tools.
- Future live integration: isolated/disposable local database and separate disposable employee/admin test accounts, approved and configured by the developer.
- Current environment/credential variable values remain local and blank in the supplied Postman export. Never paste credentials, tokens, or database URLs into screenshots or commit them.

## 14. Testing tools

Existing: Node.js built-in test runner, `npm`, Vite, Git, and browser developer tools. Prepared: Postman Collection v2.1 collection and local environment template. No new dependency is added. Collection JSON is checked for syntax and structural consistency locally; official Postman schema validation is only claimed if an available local validator/schema can actually perform it.

## 15. Entry criteria

- Phase 5 baseline commit is present and the intended checkout is clean before planning changes.
- Request/response contracts and authorization have been checked against source.
- For future live work, use a disposable database and disposable accounts; the developer has verified the target locally.
- Required environment variables are populated privately in Postman and no exported values contain secrets.
- Employee and separately provisioned admin credentials are available; public registration is not used to grant admin.
- Ticket cleanup identifiers are generated by the current Postman test session.

## 16. Exit criteria

For this **preparation checkpoint**: test plan, cases, guide, collection, and environment files are present; JSON/structural checks pass; regression tests and build results are recorded; no live request, Atlas operation, manual test, or screenshot is falsely reported as complete.

For later testing: every required case is Passed, Failed, Blocked, or explicitly Not Executed; failures have evidence and disposition; ticket cleanup is limited to tracked disposable tickets; sensitive data is absent from evidence; no unresolved high-risk finding is silently accepted. Obtain explicit developer approval before live Postman/Mongo integration, manual browser testing, Code0 review, or Phase 6.2.

## 17. Risks and limitations

- Backend tests simulate model behavior and do not verify MongoDB driver semantics, CRUD, indexes, or database concurrency.
- Frontend tests are helper tests and do not render React or call the API.
- JWT state is client-memory-only; refresh signs out. JWT revocation and account deactivation are not implemented.
- Login/registration throttles use process-local memory and reset on restart; production proxy configuration is deployment-specific.
- No backend logout endpoint, user directory, profile-edit endpoint, or admin seed script exists.
- Search/filter/pagination, comments, assignment, status, and deletion require live workflow evidence; supplied Phase 5 screenshots do not prove them.
- Registration creates persistent user data and has no user deletion API. Only tickets created and tracked in the current disposable Postman session may be removed by the cleanup folder.

## 18. Test execution schedule

1. Preflight the clean Phase 5 commit and run automated baseline.
2. Confirm isolated test environment, start backend and frontend, check health.
3. Prepare employee and second-employee accounts; use an already authorized separately provisioned admin account.
4. Run authentication success, validation, token, and role checks.
5. Create disposable tickets and run employee create/read/edit/comment/search/filter/pagination.
6. Run admin read/edit/comment/assign/clear and lifecycle transitions.
7. Run authorization/security negative requests and frontend browser/responsive/accessibility checks.
8. After all other checks, restart the isolated backend and run only the rate-limit folder so earlier login attempts do not consume the process-local limit.
9. Clean up only current-session disposable tickets; record results and evidence.

The current Phase 6.1 work stops after preparation and regression baseline; steps 2–9 are not live-executed.

## 21. Phase 6.2 execution and evidence addendum — 2026-12-21

The developer subsequently reports manually running all 69 Postman requests and reports 69/69 passed against the local development backend. Codex did not repeat requests or connect to MongoDB. The result is not treated as independently verified because screenshot review found status mismatches for the expired-JWT and three cross-employee cases, an unresolved oversized-search variable, and unresolved cleanup ticket IDs. The no-token `/auth/me` request and `Retry-After` header lack matching screenshot evidence. See [`API_TEST_REPORT.md`](API_TEST_REPORT.md) for all request mappings and observations.

Phase 6 screenshots exist. Their inventory, evidence limitations, and sensitive-data redaction queue are in the report. The Phase 6.1 statement in §19 that no Phase 6 screenshots were yet captured describes that earlier preparation checkpoint only and is superseded for current status by this addendum. Do not commit unredacted JWT/account data.

The manual run's database identity and isolation were not established by the supplied artifacts. The health screenshot shows a connected database at that time but does not establish the target database's isolation, CRUD coverage, or database-level concurrency. Lifecycle stale contenders are sequential. The Postman 429 script checks status and safe response body but does not assert `Retry-After`; no screenshot shows that response header.

## 22. Phase 6.3 corrective evidence addendum — 2026-12-22

The developer reports corrective execution. The read-only screenshot review found evidence of 401 for `TC-AUTH-011`, 403 for all three `TC-SEC-004` operations, 400 for the oversized-search case, and 429 for rate limiting. The exact over-limit query length is not shown. The primary-ticket reread is partial evidence that unauthorized edit/comment attempts did not alter its visible title/comments.

The expired-token result (`TC-AUTH-013`), current-session ticket cleanup (`TC-TKT-031`), and `Retry-After` header remain unverified. The previously cited expired-JWT image is absent; a malformed-token 401 does not satisfy the expiry case. Cleanup placeholders remain unresolved, and the current-session allowlist guard must remain enabled. No manual screenshot displays response headers for `Retry-After`. Refer to [`API_TEST_REPORT.md`](API_TEST_REPORT.md) for the full status table.

The initial **69/69** total remains developer-reported and is not an independently verified corrected total. The current screenshot directory has 78 Phase 6 files; all show identifiable Postman account/workspace chrome, and selected response screenshots contain JWT, account, or ticket data. Do not commit them until redacted. The API test target's database isolation is still unknown. Automated model-double tests and this screenshot review do not establish real MongoDB CRUD, indexes, or database concurrency. No confirmed application defect is established by the screenshots reviewed.

## 19. Screenshot evidence collection

Use the exact filename and capture instructions in `docs/MANUAL_TESTING_GUIDE.md` §9. Save genuine VS Code/terminal/Postman/browser captures under `docs/screenshots/`. Capture only after the corresponding activity occurs. At the Phase 6.1 preparation checkpoint no Phase 6 screenshots had been captured or added; the Phase 6.2–6.3 evidence is recorded in the later addenda. Before saving evidence for publication, redact user emails, passwords, JWTs, database connection strings, personal data, and unrelated private tabs/notifications.

## 20. Test reporting procedure

For each case in `docs/TEST_CASES.md`, record execution date, environment, actual HTTP/UI result, pass/fail/block reason, and evidence filename. Keep simulated automated outcomes distinct from Postman/manual/browser/live Mongo results. Summarize counts by module, note unexecuted tests, link real evidence with relative Markdown paths only after confirming each file exists, and preserve previous phase history. Do not claim database integration, security certification, or complete manual testing without matching evidence.

## 23. Phase 6.7.2 latest automated regression addendum — 2026-12-22

The latest verified automated baseline is **40 backend tests plus 14 frontend tests (54 total), 0 failed, 0 skipped**. The suite passes with the repository's built-in Node test runner. The production build and JavaScript syntax checks passed at the targeted correction checkpoint. The earlier 39 backend / 53 combined baseline in the Phase 6.1 and Phase 5 records is historical and remains there for chronology.

A focused backend test sends valid JSON larger than the configured `100kb` limit through `createApp` to the registration route. It verifies HTTP 413, the safe generic `{ error: { message: "Request body is too large." } }` response, no submitted sentinel in the response, and zero fake User-model calls. The parser limit was not raised. The test covers a validly signed expired JWT in the automated authentication suite and a 101-character search in the ticket suite; those are model-double/loopback HTTP tests, not manual Postman evidence.

Backend tests use in-memory User/Ticket model doubles and temporary loopback HTTP listeners. Frontend tests exercise helper functions, not rendered React components or browser interactions. No live MongoDB integration, browser suite, React component suite, or automated accessibility audit is included. Developer-reported manual UI observations are separately itemized in `DEVELOPMENT_LOG.md`; corrective Postman screenshots remain partially evidenced as described above. The developer-reported 69/69 Postman total is not independently verified as a corrected full run.
