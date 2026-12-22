# CodeZero Usage Log

## Activity 1 — Mongoose Ticket Schema Review

**Date:** 20 December 2026
**Phase:** Phase 2 — Backend foundation
**Tool and provider:** CodeZero VS Code extension using OpenRouter
**Reviewed file:** `server/src/models/Ticket.js`

### Purpose and review findings

The review covered ten requested areas. CodeZero's overall assessment was that the schema was generally well-constructed, with proper field constraints, types, enum restrictions, defaults, timestamps, and indexes. It also identified these gaps or decisions for later work:

1. Required fields and their length constraints were present.
2. Field types matched the intended ticket and comment data.
3. Category, priority, and status enums were defined.
4. The ticket ID, priority, status, assignee, and comments had defaults.
5. `createdBy` and `assignedTo` used `User` ObjectId references, but the schema did not verify that referenced users exist.
6. Embedded comments had a suitable structure, with `createdAt` but no `updatedAt`.
7. Ticket timestamps were enabled; comment timestamps intentionally tracked creation only.
8. Three indexes were declared; CodeZero suggested an additional status-only index.
9. Ticket IDs used UUID-based generation and a unique index; CodeZero suggested an additional pre-save check.
10. The remaining maintainability and integrity concerns were evaluated against current product scope rather than applied automatically.

### Seven recommendations and decisions

| CodeZero recommendation | Decision | Reason / follow-up |
| --- | --- | --- |
| Add a pre-save ticket ID uniqueness check. | Rejected. | The extra query cannot prevent concurrent races. Keep UUID generation and the MongoDB unique index. No database duplicate-key enforcement test was run. |
| Add a single-field status index. | Rejected for now. | The existing compound index begins with `status`, which supports status-prefix queries. No index performance benchmark was run. |
| Add `updatedAt` to comments. | Deferred. | Comment editing is not currently required. Preserve the existing created-at-only comment timestamp. Revisit if comment editing enters scope. |
| Validate user existence in a pre-save hook. | Deferred to API/service work. | Validate reference existence and authorization in the service/controller layer when those flows are implemented; do not add database lookups to this schema hook. |
| Review the description minimum length. | Reviewed; retained. | Keep the existing minimum of 10 characters. Make frontend validation match when the ticket form is implemented. |
| Consider unique ticket titles. | Rejected. | Different users can report similar issues, so titles must remain non-unique. |
| Document index purposes and ticket ID generation. | Accepted as documentation-only work. | The ticket ID strategy comment and purpose comments above the existing index declarations were manually updated. No index options were changed. |

CodeZero also noted that Mongoose uses `isModified()` rather than `modified()` where modification checks are needed. No hook or modification check was added as part of this review.

### Manual changes and schema boundary

After reviewing the suggestions, the user manually applied documentation comments explaining UUID-based ticket ID generation and the purpose of each existing index. CodeZero's suggested additions to index options were not kept because index options affect database configuration. No CodeZero implementation of the retained comments is claimed here.

The current model preserves its existing fields, validation rules, defaults, enums, timestamp settings, and three index declarations. No pre-save hooks, new validators, or indexes were added. The current source and review evidence show the changes are comments only.

### Verification and limits

- The user manually ran `node --check server/src/models/Ticket.js`; it passed.
- The user inspected the existing index declarations.
- Independent verification for this completion pass: `node --check` passed, a no-database Mongoose model validation smoke check passed, and runtime schema metadata matched the existing enum values and three index declarations.
- This workspace has no Git commits, so no committed pre-review file is available for a before/after `git diff`. The preservation review used the current model, saved review screenshots, and runtime schema metadata.
- No MongoDB CRUD operation, live index creation/inspection, or duplicate-key enforcement test was run. Declaring a unique index in the model is not evidence that database enforcement was exercised.
- The successful health check confirms connectivity at that time; it is not a CRUD or index test.

### Evidence

Screenshots are stored in `docs/screenshots/`, including `code0-01-review-findings.png`, `code0-01-recommendations.png`, `code0-01-engineering-decisions.png`, `code0-01-suggested-code.png`, `code0-01-corrected-index-change.png`, `code0-01-rejected-index-change.png`, and `code0-01-syntax-verification.png`.

## Activity 2 — Authentication Review

**Date:** 20 December 2026

**Phase:** Phase 3 — Authentication and authorization

**Tool and provider:** CodeZero VS Code extension using OpenRouter

**Review performed by:** The user, independently in VS Code

**Review mode:** Read-only; CodeZero did not edit files or execute tests

### Objective and scope

The user requested a security and code-quality review of the Phase 3 authentication implementation. The review covered registration and role assignment, password hashing and validation, login behavior, JWT issuance and verification, rate limiting and reverse-proxy behavior, API error and response handling, account status, test coverage, and the modular architecture. The reviewed files and the original prompt are preserved in the screenshots listed below. The user's terminal verification before the follow-up hardening was 10 tests passed and JavaScript syntax checks passed; those results are separate from CodeZero's read-only review.

### Findings, original recommendations, and decisions

Decision summary: AUTH-05 and AUTH-15 were accepted and implemented. AUTH-03 and AUTH-09 were accepted with safer implementation details; AUTH-04 was modified to keep proxy trust off by default and require deployment-specific configuration. The invalid illustrative dummy hash shown in CodeZero's AUTH-03 example and a blanket `trustProxy: true` setting were rejected because neither is safe to copy without validation. AUTH-01, AUTH-02, AUTH-08, AUTH-11, AUTH-12, and AUTH-16 were retained as existing controls or sound design. AUTH-06, AUTH-07, AUTH-10, AUTH-13, and AUTH-14 were deferred for the reasons below.

| Finding | Reported severity | CodeZero finding and original recommendation | Decision and reason |
| --- | --- | --- | --- |
| AUTH-01 | Informational — confirmed control | Employee-only public registration was correctly enforced. Maintain the behavior; do not accept a public `role` field. | **Retained.** Registration still assigns `employee` server-side and strict validation rejects unknown fields. |
| AUTH-02 | Informational — confirmed control | Public registration could not escalate a user to admin. Keep role assignment out of signup; protect any future admin role-management route with role authorization. | **Retained.** The existing role and validation controls remain in place. |
| AUTH-03 | Medium | Missing users skipped `bcrypt.compare`, creating a login response-time distinction. Always compare against a valid dummy hash when the account is absent. | **Accepted with the illustrative code rejected.** The fixed example hash in the review is not a valid usable bcrypt hash, so it was not copied. A controller-local valid dummy hash is generated with the configured cost; comparison runs for known and unknown users, and both failures return the same generic `401`. This reduces the timing distinction; it does not guarantee perfectly constant response times. |
| AUTH-04 | Medium | Express did not define proxy trust, so IP rate-limit behavior could be wrong behind a reverse proxy. CodeZero suggested configuring a suitable proxy hop count and/or rate limiter trust/key settings. | **Modified; blanket proxy trust rejected.** Express trust proxy is explicitly `false` by default. Forwarded IP headers remain untrusted until an operator configures the exact deployment proxy chain. A numeric hop count is safe only where the chain length is fixed and every path is controlled; a blanket `trustProxy: true` setting was rejected. No unsupported limiter options were added. |
| AUTH-05 | Medium | IP-only limits do not constrain password spraying spread across IP addresses. Add a temporary per-email failed-attempt counter alongside the IP limit and clear it after successful login. | **Accepted and implemented with bounded process-local storage.** Emails are normalized, five failures temporarily block further authentication for that identifier for 15 minutes, successful login clears state, expired entries are cleaned, and the map is capped at 10,000 entries. Unknown and known account failures have the same response. This state is in-memory and is not shared across application instances. |
| AUTH-06 | Medium — architectural | JWTs cannot be revoked before expiry; password or account changes do not invalidate already issued tokens. CodeZero suggested a version/revocation signal (such as `tokenVersion` or `passwordChangedAt`) and shorter access tokens/refresh tokens for higher-security sessions. | **Deferred.** Keep the configured expiration and current one-hour default. Revocation/versioning changes the user/session design and is not needed for this focused Phase 3 hardening. |
| AUTH-07 | Low | Registration's `409` response confirms that an email is already registered. CodeZero suggested documenting the tradeoff or using a generic response and email notification. | **Deferred as an acknowledged product tradeoff.** The explicit duplicate-email `409` is useful to registration users and is part of the current API contract. Avoiding enumeration would require a different signup UX, such as generic messaging and email follow-up. Login errors remain generic. |
| AUTH-08 | Low | Login accepts any non-empty password, so accounts created before the current registration policy could have weak passwords. CodeZero recommended auditing/migrating pre-existing weak hashes and ensuring all user-creation paths enforce the registration rule; it noted that login normally should not enforce a new strength rule. | **Retained and documented.** Registration continues to enforce the 12-character minimum and 72-byte bcrypt input limit. No login-time strength requirement was added. There is no migration/audit because no real database was accessed. |
| AUTH-09 | Low / Informational | `passwordHashRounds` was passed to bcrypt without construction-time validation. CodeZero suggested an integer in bcrypt's supported 4–31 range to prevent invalid or excessive values. | **Accepted with a stricter environment policy.** Production and non-test configuration must use cost 12. Only explicit isolated `NODE_ENV=test` construction accepts reduced costs, bounded to 4–16 to keep tests controlled. Invalid, fractional, non-numeric, and excessive values are rejected. |
| AUTH-10 | Informational | Register/login return a Bearer token in JSON, leaving storage decisions to the client. CodeZero warned against `localStorage`/`sessionStorage` because of XSS exposure, and suggested in-memory storage or an `HttpOnly` cookie. | **Deferred to frontend work.** Preserve the existing Bearer-token API response contract. The frontend should prefer in-memory storage; adopting cookies would require an explicit transport and CSRF design decision. |
| AUTH-11 | Informational — good practice | Centralized error handling hides internal 500 details from clients. CodeZero recommended retaining safe responses while considering secured internal diagnostics that exclude credentials and password-bearing bodies. | **Retained.** Safe centralized error responses remain. No logging behavior was added in this task, and errors are not claimed to have been operationally logged. |
| AUTH-12 | Informational — good practice | Password hashes are excluded at the schema/query/serialization and controller response layers. Keep future serialization paths from reintroducing them. | **Retained.** Public users continue to be created from an explicit field allowlist. Tests assert that hashes are absent from registration, login, and `/me` responses. |
| AUTH-13 | Informational — gap, not a vulnerability yet | The `User` schema has no active/enabled/deactivated status. CodeZero recommended considering an `isActive` field and enforcing it during authentication if account deactivation becomes a requirement. | **Deferred.** Account lifecycle needs a product requirement and a schema change. No User schema change was authorized or made. |
| AUTH-14 | Not visible in the saved screenshot excerpt — test-coverage gap | Fake-model tests do not verify live MongoDB duplicate-index enforcement or actual E11000 driver behavior. CodeZero recommended a clearly separate opt-in integration suite against a local or disposable test database. | **Deferred.** The existing simulated test remains fast and isolated. Real MongoDB integration requires a separately authorized disposable database; Atlas was not contacted. The severity label is not legible in the retained AUTH-14 screenshot, so it is left unasserted rather than guessed. |
| AUTH-15 | Low / Informational — test-coverage gap | Existing tests did not exercise algorithm confusion, wrong signing keys/claims, or tampered JWTs even though the verifier constrained these values. CodeZero recommended explicit rejection tests. | **Accepted and implemented as tests.** Tests now reject unsigned tokens, unsupported algorithms, wrong secrets, issuer/audience mismatch, tampered signatures, and expired tokens with the same generic `401`. No verifier logic change was needed. |
| AUTH-16 | Informational — positive architecture finding | Factory functions and dependency injection, centralized Zod validation, and shared error handling make the code testable and maintainable. Keep this structure and use validation/auth middleware consistently for future routes. | **Retained.** The follow-up uses the existing modular structure and dependency-injection seams. No architecture rewrite or dependency was added. |

### Implementation and verification attribution

CodeZero's Activity 2 was a review only. The user performed that review; CodeZero did not apply code changes or run tests. Afterward, Codex independently confirmed the relevant source findings and implemented the accepted AUTH-03, AUTH-04, AUTH-05, AUTH-09, and AUTH-15 follow-ups. The User and Ticket schemas, endpoint paths, response shapes, dependencies, and unrelated behavior were preserved.

The user reported the pre-hardening terminal result as 10/10 tests passed plus successful JavaScript syntax checks. After the follow-up changes, Codex ran `npm test`: **15 passed, 0 failed**. This includes the original ten cases plus five added security cases for login comparison, per-account throttling/store bounds, bcrypt cost validation, and JWT rejection conditions. Codex also ran `node --check` across all JavaScript files under `server/src` and `server/test`; all passed. The HTTP tests use a fake in-memory User model and temporary loopback listeners. The E11000 case is simulated. No MongoDB connection, CRUD operation, live unique-index enforcement, or duplicate-key behavior against a real server was tested.

After the hardening, the user independently reran verification in the VS Code terminal. The user-reported results were `npm test`: 15 tests, 15 passed, 0 failed, 0 skipped, duration `556.894417 ms`; JavaScript syntax checks passed; `git check-ignore -v server/.env` showed `.gitignore` line 2; and `git diff --check` passed. These independent results are distinct from the earlier test run visible in `phase-3-security-test-results.png`, which shows a different execution time. No screenshot of the current `556.894417 ms` run was supplied.

### Remaining limits

- Timing defenses equalize the bcrypt comparison path for current known/unknown account cases but cannot promise identical end-to-end response times.
- Per-account failures and `express-rate-limit` counters use process-local memory. They reset on restart and do not coordinate across instances; production multi-instance deployments need a shared rate-limit and attempt store.
- Proxy trust remains disabled until deployment-specific configuration is made and reviewed against the actual network path.
- JWT revocation, account activation/deactivation, frontend token storage, and real MongoDB integration remain future decisions.
- Registration `409` still reveals that an email is registered by design.

### CodeZero Activity 2 evidence

The following 15 user-provided CodeZero screenshots were checked against the files in `docs/screenshots/`. Relative Markdown image paths are used so the evidence renders from this document.

#### Prompt and review scope

![CodeZero Activity 2 prompt](screenshots/code0-02-prompt.png)

![CodeZero review scope](screenshots/code0-02-review-scope.png)

![CodeZero review execution](screenshots/code0-02-review-execution.png)

#### Findings and recommendations

![Registration and role security findings](screenshots/code0-02-registration-security.png)

![Password hash and account status findings](screenshots/code0-02-password-hash-account-status.png)

![Email enumeration findings](screenshots/code0-02-email-enumeration.png)

![Login timing finding](screenshots/code0-02-login-timing.png)

![Proxy and rate-limiting findings](screenshots/code0-02-proxy-rate-limiting.png)

![Account lockout and JWT findings](screenshots/code0-02-account-lockout-jwt.png)

![Bcrypt validation findings](screenshots/code0-02-bcrypt-validation.png)

![Token storage and error handling findings](screenshots/code0-02-token-storage-errors.png)

![MongoDB integration and JWT test findings](screenshots/code0-02-integration-jwt-tests.png)

![Prioritized recommendations](screenshots/code0-02-prioritized-recommendations.png)

![Manual verification checklist](screenshots/code0-02-verification-checklist.png)

![Overall CodeZero security assessment](screenshots/code0-02-security-assessment.png)

## Activity 3 — Ticket API security review and validation follow-up

**Date:** 21 December 2026
**Phase:** Phase 4 — Ticket management API
**Review performed by:** The user with CodeZero in VS Code using OpenRouter
**Review mode:** Read-only; CodeZero did not edit files or run tests
**Independent follow-up:** Codex inspected the original review, source, tests, and supplied screenshots, then implemented only the justified pagination and test-coverage changes below.

The complete original findings are preserved unchanged in [the Activity 3 review](reviews/CODE0_ACTIVITY_03_REVIEW.md). The following table keeps CodeZero's reported severity separate from the independent assessment. The lifecycle remains exactly `Open → In Progress → Resolved → Closed`, with `Resolved → In Progress`, terminal `Closed`, admin-only status changes, and idempotent same-status requests. No User or Ticket schema changes were made.

| Finding / original severity | Original concern or recommendation | Independent assessment and source evidence | Decision, implementation, and related tests | Remaining limits |
| --- | --- | --- | --- | --- |
| **TICKET-01 — Low** | Missing or invalid authentication dependencies could throw and return `500`; validate configuration and make the failure generic. | **Potential configuration risk; existing protections close it.** `config/env.js` validates required JWT and database settings before startup. `createAuthenticate` rejects absent model/secret dependencies at router construction. `server.js` catches startup failures and emits a generic message; `errorHandler.js` returns a generic 500 body. | **No code change.** Kept startup checks and centralized safe errors. The new generic internal-error test exercises response sanitization; startup configuration is confirmed by source inspection. | Startup configuration and MongoDB connection failure paths were not exercised in this test suite; no credentials or `.env` were read. |
| **TICKET-02 — Medium** | No ownership bypass was detected; add ownership logging and tests for non-owner access. | **Existing protection and coverage.** `ensureOwnerOrAdmin` guards individual read, core-field update, and comment operations. Employee list queries add `createdBy` in `buildTicketFilter`; employee update writes also include owner and Open-state predicates. | **Ownership logging rejected as unnecessary scope.** Existing tests cover cross-user read/update/comment and employee list scoping. No IDOR was reproduced. | No dedicated persistent audit trail exists. |
| **TICKET-03 — Low** | Admin-only status, assignment, and delete routes are guarded; keep the role checks documented. | **Existing protection and coverage.** `ticketRoutes.js` applies `requireRole('admin')` to status, assignment, and deletion endpoints. | **Retained.** Existing tests deny employee status, assignment, and deletion requests and exercise authorized admin operations. No route or middleware changes were needed. | Route guards are verified with in-memory users, not a live database. |
| **TICKET-04 — High** | No IDOR was detected; add audit logging to ownership checks. | **Original High severity is not supported by the reported evidence. Existing protection.** Owner checks guard get/update/comment; list queries are user-scoped. Existing tests cover cross-user attempts. | **Broad audit logging rejected.** No IDOR defect was confirmed, and a complete audit subsystem is outside this phase. Source and test coverage were retained. | Persistent security-event auditing could help incident forensics if later required by product or operations. |
| **TICKET-05 — Medium** | No mass-assignment vector was found; retain explicit allowlists, optionally extract a shared whitelist. | **Existing protection and coverage.** Strict Zod schemas reject unknown fields; controllers explicitly select writable fields for create/update, set comment author from the authenticated user, and handle status/assignment via separate routes. | **Recommendation retained; no abstraction added.** Existing tests cover create and update attempts to change status, owner, assignee, comments, and comment author. | Future route changes must preserve strict schemas and explicit write fields. |
| **TICKET-06 — High** | Search is escaped and queries are structured; consider restricting input to alphanumeric characters to reduce ReDoS risk. | **False positive for injection; existing protection.** `escapeRegExp` uses standard regex metacharacter escaping, query values are supplied through Mongoose filter objects, and search length is capped at 100. The review reports no demonstrated injection. | **Keep standard escaping; reject an alphanumeric-only restriction.** Updated the regex test to prove `.*` matches literal text only; added a `$where` rejection assertion. | Tests establish validation and literal matching under the fake model; no production-load or database query-plan benchmark was run. |
| **TICKET-07 — Low** | Validation appears comprehensive; verify every route validates all request parts. | **Existing protection.** Create/update/status/assignment/comment bodies, ticket IDs, and list query inputs use strict Zod schemas. Every route validates its applicable body, path, or query input. | **Retained.** Existing test coverage includes invalid enum/status values, invalid ObjectIds, unknown fields, invalid assignment IDs, and invalid query inputs. | Validation does not replace database constraints or authorization checks. |
| **TICKET-08 — Medium** | Search escaping may allow ReDoS; page maximum 10,000 may permit costly skips. Suggested stricter escaping or lower cap/cursor pagination. | **Potential pagination performance risk confirmed; regex claim unsubstantiated.** Search has standard escaping and a 100-character limit. Offset pagination allowed up to page 10,000 before this follow-up. | **Accepted lower page cap only.** Maximum page is now 1,000; maximum limit remains 100; maximum offset is `(1000 - 1) × 100 = 99,900`. Rejected unnecessary all-character escaping and cursor redesign. Added max-page, over-limit, and overlong-search tests. | Offset queries can still become slower at large collections; no benchmark was run. Cursor pagination remains out of scope. |
| **TICKET-09 — Low** | Ownership and comment length checks exist; add per-user comment rate limiting. | **Existing protection; optional enhancement.** `addComment` checks owner/admin and its write filter preserves employee ownership. `commentSchema` trims and limits body to 1–3000 characters. No ownership bypass was found. | **Per-user comment rate limiting deferred.** Existing ownership/validation tests remain; no immediate defect justified a new state store or policy. | Comment posting has no per-user rate limit. Add one if abuse telemetry or product requirements justify it. |
| **TICKET-10 — Medium** | Assignment accepts valid user IDs and rejects nonexistent users; optionally require active accounts. | **Existing protection; optional product policy.** Assignment validates ObjectId or null and checks `UserModel.findById`. The User schema has no activation field and the ticket requirements impose no assignee role restriction. | **Preserved current assignment rules.** No activation field or role restriction was added. Existing test covers assignment, clearing, and missing users. | User activation/deactivation and assignee eligibility require a separate product/schema decision. |
| **TICKET-11 — Medium** | Admin can delete any ticket; add deletion audit logging. | **Existing admin protection; optional forensic enhancement.** Delete route is guarded by `requireRole('admin')`; employee denial is tested. | **Persistent audit logging deferred.** No new logging subsystem was added. Existing tests cover employee denial and admin deletion. | Deletion is permanent and there is no persistent audit record or restore flow. |
| **TICKET-12 — Low** | Ticket/comment responses use field allowlists and omit password hashes; retain the pattern. | **Existing protection; added regression coverage.** `toPublicTicket` and `toPublicComment` construct explicit response objects. | **Retained and tested.** Added a test that seeds sensitive/internal sentinel properties on fake ticket/comment records and asserts only allowlisted response keys are returned. | This response test uses a fake model and does not inspect real serialized database records. |
| **TICKET-13 — Low** | Centralized errors map known conditions and hide internal details; keep messages consistent and user-friendly. | **Existing protection; added regression coverage.** `errorHandler.js` maps app, validation, cast, duplicate-key, malformed-JSON, and unexpected errors. Unexpected errors produce a generic client response and only a fixed generic log message. | **Retained.** Added a simulated model-error test asserting HTTP 500 returns the generic message without the internal diagnostic sentinel. | The test confirms API response sanitization, not operational monitoring or production log retention. |
| **TICKET-14 — Medium** | Status writes match the previously observed status; concern was raised about stale updates. Review also employee edits racing status changes. | **Existing atomic protection, with a test gap.** Status writes match `_id` and observed status. Employee writes match `_id`, `createdBy`, and `status: 'Open'`. A missed predicate returns conflict rather than applying stale data. | **No schema/version/session change.** Added deterministic in-memory interleaving tests: simultaneous valid `Resolved` transitions produce one success and one `409`; an admin transition racing an employee edit leaves the title unchanged and returns `409`. | These are simulated conditional-write interleavings. Real MongoDB atomicity and database-level concurrency remain unverified. |
| **TICKET-15 — Medium** | Review claimed missing tests for concurrency, transitions, mass assignment, extreme pagination/search, ObjectIds, and admin authorization. | **Partially confirmed test-coverage gap.** The original 34 tests already covered lifecycle transitions, stale conditional writes, mass assignment, invalid IDs, cross-user access, and employee attempts at admin endpoints. A direct simultaneous status race, employee/status race, upper pagination boundary, overlong search, sensitive ticket response fields, and generic ticket 500 response lacked focused cases. | **Accepted only the genuine gaps.** Added five test functions; updated the existing regex test. The suite increased from 34 to 39; all 39 passed. The new cases cover simultaneous status writes, employee edit/status interleaving, page 1000 vs 1001, 101-character search, `$where`, response allowlists, and generic internal errors. | All HTTP/model behavior is simulated with in-memory doubles; these tests do not establish live database behavior. |
| **TICKET-16 — Low** | Code is modular and maintainable; continue linting/formatting and document patterns. | **Positive architectural assessment.** The existing Express router/controller/validation/middleware split and injected model seams remain suitable for this scope. | **Retained existing architecture.** Changes are limited to the page bound, tests, and documentation; no new subsystem or schema change was introduced. | No separate linter or formatter was added. |

### Verification attribution and actual results

CodeZero Activity 3 was performed by the user and was read-only. CodeZero did not make the changes recorded above and did not run the tests. Codex independently reviewed the report and code, implemented the page cap and five regression tests, then ran the suite. The initial sandboxed `npm test` attempt could not bind the tests' temporary `127.0.0.1` listeners (`EPERM`); rerunning with loopback test access completed successfully: **39 passed, 0 failed, 0 skipped**. Before this follow-up, the suite had 34 passing tests. The 39 tests use fake in-memory User/Ticket model doubles and temporary loopback HTTP listeners. No Atlas connection, real MongoDB CRUD, live index enforcement, or database-level concurrency test was performed.

### Activity 3 evidence

All five user-provided Activity 3 screenshot files below were found in `docs/screenshots/`. The Markdown paths are relative to `docs/CODE0_USAGE.md`.

![CodeZero Activity 3 prompt](screenshots/code0-03-prompt.png)

![CodeZero Activity 3 review execution](screenshots/code0-03-review-execution.png)

![CodeZero Activity 3 security assessment and findings](screenshots/code0-03-security-assessment.png)

![CodeZero Activity 3 prioritized recommendations](screenshots/code0-03-prioritized-recommendations.png)

![CodeZero Activity 3 verification checklist](screenshots/code0-03-verification-checklist.png)

### Remaining limitations

- Ticket CRUD and concurrent conditional writes are tested against fake in-memory models; real MongoDB CRUD, Mongoose driver behavior, live indexes, and database-level races remain untested.
- Offset pagination is capped but can still be slower for large collections; no benchmark or cursor-based pagination was performed.
- Per-user comment throttling and persistent audit logging for ownership checks/deletion remain future enhancements.
- The response and generic-error regression tests verify API serialization using the isolated test app, not production deployment behavior.
- Phase 5 remains unstarted. The user must independently verify this follow-up and approve any next phase.

## CodeZero Activity 4 — React ticket creation form review

**Date:** 21 December 2026
**Phase:** Phase 5 — React frontend
**Review performed by:** The user with CodeZero in VS Code using OpenRouter
**Review mode:** Read-only; CodeZero did not edit files or execute tests
**Verdict:** PASS WITH RECOMMENDATIONS
**Independent follow-up:** Source and tests were checked against both supplied report versions. Only the duplicate-submit defense-in-depth correction and focused tests were added; no backend contract or schema changed.

The CodeZero report listed **11 findings: 9 Low and 2 Medium; no High or Critical findings**. Its executive summary overstates three items as security gaps even though the detailed report itself acknowledges that description trimming, assignee existence checking, and backend priority validation are already implemented. Those claims are assessed below against source and tests.

### Finding-by-finding assessment

| Finding / reported severity | Original concern | Independent source and test evidence | Decision and correction | Verification / limit |
| --- | --- | --- | --- | --- |
| **FORM-001 — Low** | Description length validation allegedly counts untrimmed characters and permits whitespace-only text. | `client/src/utils/validation.js` trims into `cleanDescription` before checking 10–5000 characters. Backend `descriptionSchema` also trims before its bounds. Whitespace-only input therefore fails. The textarea `maxLength={5000}` does count raw browser input. | **Validation defect rejected; usability limit recorded.** Kept the browser cap. Added trimmed min/max and whitespace-only helper tests. | Unit tests validate the helper. They do not render a browser textarea. Raw whitespace can consume part of the UI cap, but this does not bypass backend validation. |
| **FORM-002 — Low** | No reliable repeated-submit guard; report also speculates that a hanging request prevents `finally`. | `TicketForm.jsx` already disables the submit button during a request and resets state in `finally`; a request that never settles can keep the button busy, but that is a hung request, not proof of a duplicate. State updates alone do not provide a synchronous guard for a repeated submit event before rerender. | **Accepted as defense in depth.** Added a synchronous ref-backed lock around submission. It is independent of `submitError` and releases in `finally`. | Two focused helper tests prove concurrent calls run once and a failed request releases the lock. No React DOM or live-network double-click test was run. |
| **FORM-003 — Low** | Alert feedback may not be announced unless focus moves. | `Feedback.jsx` uses `role="alert"`; ticket fields have visible labels, `aria-invalid`, and `aria-describedby` links to hint/error text. `role="alert"` already supplies an implicit assertive live-region semantic. | **Optional recommendation not applied.** No redundant `aria-live` or focus-stealing behavior was added without evidence of an announcement failure. | Source inspection only; no screen-reader session was performed. |
| **FORM-004 — Medium** | Client cannot know whether a format-valid assignee ID exists; CodeZero itself says the backend returns 404. | Frontend checks 24-hex format. Strict backend `assignmentSchema` validates ObjectId-or-null, assignment route is admin-only, and `assignTicket` checks `UserModel.findById`, returning 404 when absent. `server/test/ticket.test.js` tests employee denial, valid assignment, nonexistent user, and clearing. | **False positive as a backend security gap; no duplicate lookup added.** The current ID-entry UX remains because no user-directory endpoint exists. | The fake-user-model API test passed in the suite; it does not exercise a live MongoDB reference. |
| **FORM-005 — Medium** | A malicious client might submit an invalid priority if server Zod validation were bypassed. | The server derives allowed priorities from the Ticket schema and uses a strict Zod enum in create/update schemas. The ticket test now includes a valid create payload with only `priority: "Urgent"` changed and asserts HTTP 400. | **False positive.** This is the server-side control the recommendation asks to retain; no UI or API change was needed. | Covered by the isolated ticket API test suite; not a live MongoDB test. |
| **FORM-006 — Low** | Identical create requests after retry can create two tickets. | Ticket public IDs are generated server-side and have a unique schema index. Identical issue content may represent two legitimate reports; no content-uniqueness or idempotency contract exists. | **Deferred optional product behavior.** No content-based uniqueness or new idempotency system was added. | Live unique-index enforcement and retry behavior against MongoDB were not tested. The UI lock only prevents concurrent duplicate submits within one mounted form while a request remains pending. |
| **FORM-007 — Low** | Edit permission can become stale after the page loads. | The UI exposes the edit action only for admins or the owner while the loaded status is `Open`. The backend rechecks owner and status, and employee writes include `_id`, `createdBy`, and `status: 'Open'` in the conditional update. A stale response is displayed by the form error component. | **Authorization bypass rejected; refresh UX deferred.** Server enforcement remains authoritative; no read-before-edit request was added. | Backend stale-write behavior is covered by existing in-memory tests. React DOM stale-page behavior and live database races were not exercised. |
| **FORM-008 — Low** | Form might remain visible for a user who cannot edit. | In the current non-stale page state, the edit form is rendered only after an edit action that is shown under `canEdit`; admins retain their intended edit capability. This overlaps the stale-state scenario in FORM-007. | **False positive in the normal UI state; duplicate UX concern grouped with FORM-007.** No change that would restrict admin behavior. | Source inspection; no DOM test. |
| **FORM-009 — Low** | HTTP 429 appears as a generic error. | `ApiError` preserves backend status and message; `ErrorMessage` and auth form error state render `error.message`. The backend rate-limit message is “Too many authentication attempts. Please try again later.” | **False positive.** Do not replace a useful server message with redundant hardcoded copy. The user separately reports observing HTTP 429 and `Retry-After` during manual integration. | Source evidence plus developer-reported live manual check; Codex did not repeat that live request. |
| **FORM-010 — Low** | Raw `maxLength` whitespace issue, duplicating FORM-001. | Same validator and textarea evidence as FORM-001. | **Duplicate of FORM-001.** No second correction. | Covered by the FORM-001 boundary/helper tests. |
| **FORM-011 — Low** | The report versions disagree: one labels stale edit permissions as FORM-011; the final report labels it as missing duplicate-submit protection. | Stale permission is already represented by FORM-007 (and overlaps FORM-008). The final duplicate-submit wording overlaps FORM-002. | **Inconsistency documented; no duplicate correction.** The final report's submit concern is handled by the FORM-002 guard. Earlier stale-edit text is assessed with FORM-007/008. | Guard tests described under FORM-002. Stale UI remains backend-protected and lacks a React DOM test. |

### Additional security claims checked

- JWT/session token is held only in React memory by `AuthContext`; no browser storage is used.
- `ProtectedRoute` and route definitions control presentation, while server authentication, role middleware, ownership checks, and conditional writes remain authoritative.
- Ticket create/update bodies are strict server-side Zod objects. The form submits only title, description, category, and priority; controllers choose writable fields explicitly.
- Priority, category, status, body, path, and query validation are enforced on the server. Ticket status/owner fields cannot be mass-assigned through create/update.
- No `dangerouslySetInnerHTML` use was found under `client/src` or `server/src`. User strings are rendered as React text.
- Centralized 500 responses are generic. The temporary diagnostic change was only an accidental indentation shift of the pre-existing fixed generic log call; the original indentation was restored. No database error, stack trace, secret, or diagnostic detail is logged or returned.
- Status updates use a conditional status predicate and existing tests cover stale/concurrent update simulations. This is not evidence of live MongoDB concurrency.

### Review screenshots

All five supplied Activity 4 screenshot references were checked against `docs/screenshots/`; each file exists and is recognized as a PNG. Paths below are relative to this document.

![CodeZero Activity 4 prompt](screenshots/code0-04-prompt.png)

![CodeZero Activity 4 findings](screenshots/code0-04-findings.png)

![CodeZero Activity 4 security assessment](screenshots/code0-04-security-assessment.png)

![CodeZero Activity 4 prioritized recommendations](screenshots/code0-04-prioritized-recommendations.png)

![CodeZero Activity 4 verification checklist](screenshots/code0-04-verification-checklist.png)

### Verification attribution and limits

CodeZero performed only the read-only review. It did not implement the submission lock or run the tests. Fresh verification passed: `npm --prefix client test` **14/14**, repository-root `npm test` **53/53** (39 backend + 14 frontend), and `npm --prefix client run build` (Vite 7.3.8; 126 modules transformed). A default-sandbox root test attempt was blocked by `EPERM` on temporary loopback listeners; the successful rerun used permission for those isolated test listeners. `npm --prefix server test` cannot run because `server/package.json` does not exist; root `npm test` is the canonical server-inclusive test command. JavaScript syntax and whitespace-check results are in `docs/DEVELOPMENT_LOG.md`.

The additional lock tests exercise a pure helper used by the React component; the frontend suite still does not render React, mock API requests, or verify a live browser/API workflow. Backend tests use in-memory model doubles and temporary loopback HTTP listeners; they are simulated API behavior and do not verify real MongoDB CRUD, live indexes, or database concurrency. The user-provided live registration/login/rate-limit observations are recorded separately in `docs/DEVELOPMENT_LOG.md` as manual developer-reported results, not as Codex-run tests.

Phase 5 remains at the final verification checkpoint. The user must independently run the listed checks and approve before a commit or Phase 6.

## Phase 5 manual UI evidence (separate from CodeZero Activity 4)

These developer-provided screenshots are application UI evidence, not CodeZero findings or review output. Their files were present under `docs/screenshots/`. They show the employee dashboard, admin dashboard, admin ticket queue, and an unsubmitted ticket form. The admin queue shows search/filter controls and page `1 of 1`; visibility alone does not verify searching, filtering, or page navigation. The empty ticket form does not verify submission or validation feedback. No screenshot proves create/edit/comment/assignment/status/delete outcomes or browser duplicate-submit behavior. The developer-reported manual outcomes and their Passed / Not Verified classifications are recorded in `docs/DEVELOPMENT_LOG.md`.

![Employee dashboard UI evidence](screenshots/phase-5-employee-dashboard.png)

![Admin dashboard UI evidence](screenshots/phase-5-admin-dashboard.png)

![Admin ticket queue UI evidence](screenshots/phase-5-admin-all-tickets.png)

![Ticket creation form before submission](screenshots/phase-5-ticket-form.png)

The current automated suite and build results do not provide live MongoDB integration evidence. Backend tests use in-memory model doubles and loopback HTTP listeners; frontend tests exercise helper functions without a React DOM/browser or live API.

This later evidence appendix supersedes the earlier Activity 4 checkpoint sentence above that asked for independent verification. The user reports the CodeZero review and independent Codex verification are complete. The final pre-commit commands and actual outcomes are recorded in `docs/DEVELOPMENT_LOG.md`; approval remains pending before any commit or Phase 6 work.

## Activity 5 — Final application security and quality review

**Date:** 22 December 2026 (recorded in the Phase 6.7 follow-up)
**Phase:** Phase 6 — final regression and submission preparation
**Review performed by:** The user with CodeZero; independent verification by Codex
**Review mode:** CodeZero was reported as a review checkpoint; this document does not claim CodeZero edited files or ran commands
**Reported CodeZero verdict:** PASS WITH RECOMMENDATIONS

The original Activity 5 report, exact prompt, and Activity 5 screenshots were not supplied in this workspace for this documentation update. The verdict above is the developer-provided status. The itemized decisions below describe Codex's independent checks against the named implementation and automated tests; they are not represented as CodeZero findings or output.

### Independent finding assessment

| Review topic | Independent result | Classification / remaining boundary |
| --- | --- | --- |
| Cross-employee ticket read, edit, and comment authorization | Ticket endpoints apply owner-or-admin authorization. Backend tests cover ownership behavior; Phase 6.3 screenshot review showed 403 for all three corrected Postman denials. | No confirmed bypass. Manual before/after no-mutation evidence is partial. |
| Expired JWT enforcement | Automated tests issue correctly signed tokens with expiration in the past and assert 401; signature, algorithm, issuer, and audience checks are also tested. | Automated behavior verified with a local test secret/model doubles. Genuine expired-token Postman screenshot remains missing. |
| Oversized ticket search | Automated ticket API test sends 101 characters and asserts 400. | Automated helper/API behavior verified; the Postman screenshot does not expose the exact resolved length. |
| `Retry-After` rate-limit header | The limiter config uses express-rate-limit `standardHeaders: 'draft-8'` and disables legacy headers. | Implementation is configured to emit standard rate-limit headers; no supplied live screenshot verifies the `Retry-After` header. Evidence gap remains. |
| Process-local rate limiting | IP limiters and per-email failed-login state are process-local. | Known deployment limitation, not a bypass in the single-process development setup. |
| JWT revocation | No early token revocation endpoint or version store exists. | Known session-management limitation. |
| User deletion | No user deletion API exists. | Known product/API limitation; not a claimed feature. |
| Frontend authentication storage | JWT and user are held in React memory only. | Deliberate design with refresh-to-login tradeoff; an active page remains exposed to successful script injection. |
| Submission lock on a never-settling request | The synchronous ticket-form lock releases when the operation settles; there is no timeout/cancellation layer. | Known availability/UX limitation, not evidence that settled failures keep the lock. |
| Ticket lifecycle concurrency | Status and employee-edit writes include conditional filters; automated fake-model tests simulate stale/concurrent writes. | Application-level conditional design and simulations verified. Real MongoDB atomicity/concurrency remains untested. |
| Accessibility | Source contains labels and error associations; developer reports manual accessibility/responsiveness checks. | No automated accessibility audit or independent screen-reader assessment is claimed. |
| Live MongoDB integration | Backend automated tests use in-memory model doubles. | Known verification gap; no live CRUD/index/concurrency claim. |
| Browser and React component tests | Frontend suite covers helper functions and does not render React. | Known test-coverage limitation, not a confirmed UI defect. |
| Sensitive screenshot exposure | Phase 6 screenshots include JWTs and identifying account/record data as itemized in the API report. | Submission evidence blocker until redacted or excluded and reviewed. |
| Repository submission readiness | Remaining screenshot, Postman, and repository-wide sensitive-information checks are pending. | Do not certify safe-to-push or submission-ready yet. |

### Contradiction and test-count reconciliation

The claim that employees may comment on other employees' tickets conflicts with the implemented contract. Comment creation uses owner-or-admin authorization, and the corrected Phase 6.3 screenshots show 403 for cross-employee read, edit, and comment requests. No comment authorization bypass was confirmed. The original screenshot set had earlier 401 results caused by failed/missing authentication; those were not accepted as ownership-test passes.

The frontend test-count discrepancy was resolved by enumerating test definitions: `access-policy.test.js` has 4, `validation.test.js` has 6, `navigation.test.js` has 2, and `submission-lock.test.js` has 2, for **14 frontend tests**. The latest root test result is **54 total** (40 backend and 14 frontend), with zero failures/skips. The backend count is the 16 authentication and 24 ticket test definitions in `server/test/`.

### HTTP 413 finding and Codex correction

Codex, not CodeZero, identified that Express configured a 100 KB JSON limit while the centralized error handler treated the parser's `entity.too.large` error as HTTP 500. The targeted Phase 6.7.2 regression reproduced HTTP 500 before correction. The minimal implementation maps that specific parser error type to 413 with `{ "error": { "message": "Request body is too large." } }`; it does not trust arbitrary error status properties. The 100 KB limit remains unchanged. The test submits valid oversized JSON through `createApp`, confirms no body echo and zero fake User-model calls, and passes as part of the 40-test backend suite. Other existing centralized status behavior was preserved. This correction was made by Codex under the user's targeted approval, not by CodeZero.

### Verification and limits

At the Phase 6.7.2 checkpoint, the actual results were: root `npm test` **54 passed, 0 failed, 0 skipped**; `npm --prefix client test` **14 passed, 0 failed, 0 skipped**; Vite production build passed; JavaScript syntax checks and `git diff --check` passed. These are local automated results. The backend uses model doubles and temporary loopback HTTP listeners; no live MongoDB request was made. The API test and screenshot evidence gaps listed in `docs/API_TEST_REPORT.md` remain unresolved, and the Activity 5 review result does not certify production or repository submission readiness.
