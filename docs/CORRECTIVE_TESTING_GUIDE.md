# ResolveIT Phase 6.2.1 — Corrective Testing Guide

**Original status:** Preparation only. The original guide recorded no live corrective requests at authoring time; the later Phase 6.3 evidence review below supersedes its “pending” status statements. The proposed outcomes in sections A–I remain test instructions, not results.

This guide analyzes the Phase 6.2 evidence and prepares a later, developer-authorized rerun. It does not modify application code or the Postman collection/environment template. For the original request-by-request evidence, see [`API_TEST_REPORT.md`](API_TEST_REPORT.md).

## A. Finding-by-finding root cause analysis

| Finding | Classification | Source/evidence analysis | Current conclusion |
| --- | --- | --- | --- |
| `TC-AUTH-013`: expired-token screenshot shows 200, expected 401 | **Incorrect test data is plausible; unresolved pending live verification. No confirmed application defect.** | The collection uses `Authorization: Bearer {{expired_token}}`; its pre-request script skips the request when that variable is blank. The auth middleware calls `jwt.verify` with the configured algorithm, issuer, audience, and key; expired JWTs throw and are mapped to a generic 401. `server/test/auth.test.js` signs a token with negative expiry and confirms 401 in an isolated fake-model test. A 200 is consistent with a correctly signed token that had not expired, or a stale Postman response view; the screenshot cannot distinguish these. | The saved request references the right variable. There is no evidence that its value was genuinely expired when sent. Obtain a token by normal login and wait beyond its returned TTL before rerunning. |
| `TC-SEC-004`: cross-employee read shows 401, expected 403 | **Expired/missing/invalid credential or missing test user is plausible; exact cause unresolved. No confirmed application defect.** | The request uses `second_employee_token` and targets `ticket_id`. Authentication middleware returns 401 before ticket handling if the token is missing, malformed, expired, signed for another key/issuer/audience, or its subject no longer resolves to a user. Once authenticated, `getTicket` checks owner/admin and returns 403 for the other employee. | A 401 is an authentication failure; it is not a successful ownership test. First verify both identities and the second employee token with `/api/auth/me`. |
| `TC-SEC-004`: cross-employee edit shows 401, expected 403 | **Expired/missing/invalid credential or missing test user is plausible; exact cause unresolved. No confirmed application defect.** | The request uses `second_employee_token` and `ticket_id`. `updateTicket` authenticates, fetches the ticket, then calls `assertOwnerOrAdmin`; for a valid non-owner employee this is 403. The request body is valid and should not be reached if authentication fails. | Rerun only after validating a distinct second-employee identity and the primary ticket's `createdBy`. After a 403, verify as the primary employee that the title is unchanged. |
| `TC-SEC-004`: cross-employee comment shows 401, expected 403 | **Expired/missing/invalid credential or missing test user is plausible; exact cause unresolved. No confirmed application defect.** | The request uses `second_employee_token` and `ticket_id`. `addComment` authenticates, fetches the ticket, then checks owner/admin and returns 403 for a valid non-owner. | Rerun only after authentication and ownership preconditions are proven. After a 403, verify as the primary employee that the probe comment was not added. |
| `TC-SEC-007`: oversized-search variable unresolved | **Postman configuration/test-data defect.** | The request URL uses `search={{oversized_search}}`; the checked-in template value is blank. The capture has an unresolved variable and a response about too-small input. `listTicketsQuerySchema` trims search and enforces 1–100 characters; the existing ticket test uses 101 characters and expects 400, but that is an in-memory test. | The 400 screenshot does not verify the over-100 boundary. Set a local value of 101 harmless ASCII characters and confirm the request URL is resolved before sending. |
| `TC-TKT-031`: primary cleanup ID unresolved | **Evidence/collection-state issue; deletion unverified.** | The create-primary request saves `ticket.id` to `ticket_id` and adds it to collection variable `phase6_created_ticket_ids`. Cleanup checks that the ID, admin token, and current-session allowlist entry exist; otherwise it skips. The screenshot's unresolved URL and visible old/ambiguous response do not prove the request ran. | Do not assume the earlier primary ticket was deleted. A later cleanup request must target a ticket created by that same fresh collection session. |
| `TC-TKT-031`: second cleanup ID unresolved | **Evidence/collection-state issue; deletion unverified.** | The second create request saves `ticket.id` to `second_ticket_id` and adds it to the same allowlist. Its cleanup guard has the same checks. | Do not assume the earlier second ticket was deleted. Do not manually fill the ID or bypass the allowlist. |
| `TC-AUTH-011`: missing screenshot | **Evidence collection issue.** | The collection request is `GET /api/auth/me` with no Authorization header and expects 401. It has status and safe-error-shape tests. The screenshot of no-token `/api/tickets` is a separate request. The existing automated auth suite tests missing token as 401. | No live defect is indicated; capture this exact request in a later run. |
| `TC-SEC-011`: missing `Retry-After` screenshot | **Evidence collection/assertion gap; live behavior not verified. No confirmed application defect.** | `server/src/middleware/authRateLimit.js` enables `standardHeaders: 'draft-8'` and disables legacy headers. The locked dependency is express-rate-limit 8.7.6; its local installed implementation sets `Retry-After` when the limit is exceeded if standard or legacy headers are enabled. The centralized error handler does not clear response headers. The current Postman test checks 429 and safe JSON only, and the existing automated test checks 429 but not the header. | Source is configured to emit `Retry-After`; no saved capture confirms the live response. Inspect the response Headers tab on a later 429 and record it. Do not infer absence from a Body-only screenshot. |
| JWTs visible in screenshots | **Confirmed evidence-security issue; not an application defect.** | The employee-login and admin-login response captures visibly contain bearer tokens. The server sends tokens in API JSON by design. The app has no token revocation endpoint. | Treat the captured values as exposed until they are known to have expired or the relevant isolated server signing key has been rotated. Do not reproduce tokens in reports or new screenshots. |

### Backend behavior relevant to the findings

- `server/src/middleware/authenticate.js` accepts `Bearer <token>`, verifies HS256 with the configured issuer/audience, and maps missing or invalid/expired tokens to 401. It loads the user before attaching `req.user`.
- `server/src/controllers/ticketController.js` invokes owner/admin checks for ticket read, edit, and comment. A successfully authenticated employee who is not the ticket creator gets 403. An absent ticket gets 404.
- `server/src/validation/ticketValidation.js` defines search length 1–100 after trim. An over-limit search is a request-validation 400.
- `server/src/middleware/authRateLimit.js` configures five login attempts per 15-minute process-local window through `express-rate-limit`. The locked package version is 8.7.6. Its configured exceed-limit path sets `Retry-After` before the custom handler passes the 429 to centralized error handling.
- Existing automated tests use fake in-memory User/Ticket models and loopback HTTP listeners. They support the middleware/controller contract but are not live MongoDB integration tests.

## B. Expired JWT verification (`TC-AUTH-013`)

The collection request is wired to the right variable: its request header is `Bearer {{expired_token}}`, and its pre-request script skips when `expired_token` is empty. The checked-in environment template intentionally leaves that variable blank. Do not put a malformed literal there and call the result an expiry test.

### Safe way to get a genuine expired token

1. Use only a developer-approved isolated test backend and a disposable employee account. Do not use an account on an unapproved development or production database.
2. Run the collection's normal employee login request (`TC-AUTH-007`). The backend issues the token with its own configured signing key, HS256 algorithm, issuer `resolveit-api`, audience `resolveit-client`, and the `expiresIn` value returned in that response. The Postman test script stores the response token in the local `employee_token` environment value.
3. Copy that token only inside the private Postman environment into the local/current `expired_token` value. Do not export the populated environment, print the token in shared logs, paste it into chat, or use an online JWT decoder.
4. Wait longer than the response's `expiresIn` duration, with a small clock-skew margin. Do not log in again using the token intended for the expiry check. A token obtained directly from the backend and allowed to age past its stated expiry is correctly signed and has the expected issuer/audience; no signing secret needs to be exposed or read.
5. Run only `TC-AUTH-013`. Expected: HTTP 401; an error object with a generic string message and no stack/JWT-library/database details. The collection currently asserts HTTP 401 and safe error shape.

The expected HTTP response is generic for both malformed and expired tokens. The response text alone cannot prove expiry. Distinguish the cases through provenance: use a token received from a successful login against the same backend, preserve it unchanged, and wait past that response's TTL. `not.a.jwt`, a tampered token, a token from a different server key, or a valid token sent before its expiry can produce a 401 or 200 for different reasons and cannot stand in for the expired case. If a valid-login token still yields 200 after the wait, stop and preserve sanitized evidence; investigate which token Postman resolved and the response's capture time before changing application code.

## C. Ownership verification (`TC-SEC-004`)

All three saved requests have the correct intended wiring:

| Request | Method/path | Authorization variable | Ticket variable | Expected |
| --- | --- | --- | --- | ---: |
| Second employee cannot read primary ticket | `GET /api/tickets/{{ticket_id}}` | `second_employee_token` | `ticket_id` | 403 |
| Second employee cannot edit primary ticket | `PATCH /api/tickets/{{ticket_id}}` | `second_employee_token` | `ticket_id` | 403 |
| Second employee cannot comment on primary ticket | `POST /api/tickets/{{ticket_id}}/comments` | `second_employee_token` | `ticket_id` | 403 |

The collection's primary create test checks `ticket.createdBy === employee_id`; the second employee registration stores a separate `second_employee_id` and `second_employee_token`. On a later approved run:

1. Confirm both employee IDs are populated and distinct. Confirm the primary ticket was created after the collection's Health Check reset and its create assertion matched the primary `employee_id`.
2. Use private, temporary Postman requests (not saved changes to the collection) to call `GET /api/auth/me` with `employee_token`, then with `second_employee_token`. Both must return 200. Verify the returned IDs match their corresponding environment IDs, both roles are `employee`, and the IDs differ. Never save or screenshot the Authorization header or raw token.
3. Verify `admin_token` separately with `/api/auth/me` and confirm role `admin` before admin-only cleanup/status/rate setup as needed. The admin identity is not a substitute for either employee token.
4. Run the three saved `TC-SEC-004` requests against the primary ticket ID. Expected status is **403 Forbidden** for each. A 401 means authentication did not succeed and fails this ownership verification; do not record it as a passed denial.
5. After the edit denial, read the ticket as the primary employee and confirm the title was not changed to the probe title. After comment denial, read it as the primary employee and confirm the probe comment was not added. The saved Postman assertions currently check status and safe error shape; these no-mutation checks are additional manual observations.

## D. Environment variables and disposable data

Keep the checked-in environment template blank for all credentials, tokens, and record IDs. Populate only the private Postman local/current values. Never export or commit populated values.

| Variable | Correct preparation |
| --- | --- |
| `oversized_search` | Local value of exactly 101 or more harmless ASCII characters (for example, repeated `x`). The endpoint limit is 100. Confirm Postman resolved the variable before sending. |
| `ticket_id` | Leave blank before the run. The primary ticket create response sets it to `ticket.id` and adds that ID to the current-run collection allowlist. |
| `second_ticket_id` | Leave blank before the run. The second ticket create response sets it and adds it to the same allowlist. |
| `employee_token` | Set by primary employee registration or login response scripts. Use only a current token from the current disposable run. Keep it in Postman's private local/current value. |
| `second_employee_token` | Set by second employee registration response script. Verify it with `/auth/me` and verify its user ID is distinct from `employee_id`. |
| `admin_token` | Set by login of the separately provisioned admin account. Verify `/auth/me` returns role `admin`. Public registration must never be used to obtain this role. |
| `expired_token` | Leave blank until the genuine expired-token procedure above. Populate privately with an app-issued login token and wait past its returned TTL. |

`employee_email`, `employee_password`, `second_employee_email`, `second_employee_password`, `admin_email`, and `admin_password` must also be populated privately. Use new unique disposable employee emails if prior registrations persist; no user-delete API exists. Use only an already authorized, separately provisioned admin account.

### Ticket creation and cleanup safeguards

- Start a fresh collection tracking session by running Health Check once before creating tickets. Its pre-request script clears `phase6_created_ticket_ids`. Do not run Health Check again between ticket creation and cleanup.
- Run the two create-ticket requests and confirm their 201 response assertions. The scripts must populate `ticket_id`, `second_ticket_id`, and the current-session allowlist. Do not type existing IDs into these fields or manually add anything to the allowlist.
- Keep the collection's pre-request guard intact. Cleanup requires a nonempty `admin_token`, a ticket ID, and membership in the current-run allowlist. If the request is skipped, record it as skipped/Not Executed and do not work around the guard.
- Run each cleanup request only for a ticket created in this same fresh session. Expected: HTTP 200 and JSON message `Ticket deleted.`; the script then removes that ID from the allowlist and clears its environment field.
- The prior screenshots do not prove cleanup. Do not infer that the old primary or second tickets were deleted. Do not target prior-run, known, or manually discovered ticket IDs. Old test records require a separately authorized data-owner cleanup procedure.

## E. Corrective execution sequence

This is a deliberate request-by-request sequence, not a single unattended full-collection run. It puts cleanup before the wait-for-expiry case and leaves rate limiting last. It uses only an approved isolated local backend. Stop before any writes if the developer has not privately confirmed the target database is disposable and isolated.

1. In Postman, select the local environment and confirm only the nonsecret defaults are `base_url=http://localhost:5001` and `api_prefix=/api`. Fill required account/password variables privately; leave tokens and ticket IDs blank. Set `oversized_search` to 101 harmless characters.
2. Start the authorized isolated backend. Run **01 - Health Check** once; expect 200 with `status: ok` and `database: connected`. This response is not proof that the DB is isolated. The request also starts the ticket allowlist session.
3. In **02 - Authentication**, run these saved requests in folder order, except defer `TC-AUTH-013`: primary employee registration (201), second employee registration (201), duplicate registration (409), employee login (200), admin login (200), incorrect password (401), unregistered email (401), `TC-AUTH-018` current employee (200), `TC-AUTH-011` with no Authorization header (401), and `TC-AUTH-012` with the malformed fixture (401). Verify roles and IDs as described above. Do not run `TC-AUTH-013` yet.
4. Run **03 - Employee Ticket Operations** in its listed order. The two ticket creates must return 201 and populate both IDs plus the current-session allowlist. Confirm the first created ticket is Open and its `createdBy` matches `employee_id`.
5. Run **04 - Administrator Ticket Operations** in its listed order with the valid `admin_token` (200/201 responses as specified; the nonexistent assignee case is 404).
6. Run **05 - Ticket Lifecycle** in its listed order. Expected codes are in collection scripts. The stale contender requests are sequential; do not describe them as simultaneous concurrency.
7. Run **06 - Input Validation**, with the local 101-character `oversized_search` value. Confirm the URL is resolved and that this request returns 400 for the maximum-length rule, not because the search is empty/too short. The remaining validation statuses follow the collection (400 for invalid data; 404 for nonexistent ticket).
8. Run **07 - Authorization and Security**. Before the three `TC-SEC-004` requests, complete the identity checks above. Expected: missing token 401, malformed token 401, each cross-employee request 403, employee assignment/delete 403, and CORS preflight 204. Verify no mutation from the denied edit/comment.
9. Run **09 - Test Data Cleanup** now, before waiting for token expiry. Confirm both IDs are still from this session and tracked. Run each guarded delete once; require 200 and `Ticket deleted.`. If either is skipped, stop and leave it Not Executed. Do not rerun Health Check.
10. For expiry evidence, run `TC-AUTH-007` once more to issue a fresh employee token and privately copy its local value into `expired_token`. Wait longer than the login response's `expiresIn` plus a margin; then run `TC-AUTH-013`. This avoids relying on an unknown or malformed token and avoids keeping ticket cleanup dependent on a token after a long wait.
11. For rate limiting, restart the same isolated backend process to clear its process-local limiter. Do not rerun Health Check or ticket requests. Run only **08 - Rate Limiting**: attempts 1–5 should be 401; attempt 6 should be 429. On the 429 response, inspect the Headers tab for `Retry-After` and record its numeric seconds value privately. The current collection tests do not assert this header; no collection edit is authorized in this preparation step.
12. Capture the evidence names below only after each corresponding request. Do not include raw tokens, passwords, Authorization headers, full user identities, ticket IDs, database URI, or unrelated personal panels in committed screenshots.

## F. Expected statuses and assertions for corrective cases

| Case | Expected response | Current collection assertions / additional check |
| --- | --- | --- |
| `TC-AUTH-011` no token | 401 | HTTP 401; JSON `error` object with message string; no stack/database/JWT detail. Header absent. |
| `TC-AUTH-013` genuinely expired signed token | 401 | HTTP 401; safe generic error shape. Confirm the source token was issued by this backend and aged beyond its returned TTL. |
| `TC-SEC-004` read/edit/comment | 403 each | HTTP 403 and safe error shape. After edit/comment, primary owner's GET shows no mutation. Never count 401 as a pass. |
| `TC-SEC-007` oversized search | 400 | HTTP 400 and safe error shape; request has a resolved search value longer than 100 characters and response is for the max-length validation. |
| `TC-TKT-031` each current-run cleanup | 200 each | HTTP 200, JSON response object, message `Ticket deleted.`; collection removes the ID from its allowlist. Never bypass guard. |
| `TC-SEC-011` limiter | 401 ×5, then 429 | Current collection checks status and safe JSON. Additionally inspect 429 Headers for `Retry-After` with a positive delta-seconds value; capture headers. This is manual verification until a separately approved collection assertion is added. |

## G. Screenshot filenames and redaction

Suggested new names for future evidence (do not overwrite existing files):

| Evidence | Suggested filename |
| --- | --- |
| Primary `/auth/me` identity preflight | `phase-6.2.1-preflight-primary-employee-me.png` |
| Second employee `/auth/me` identity preflight | `phase-6.2.1-preflight-second-employee-me.png` |
| Admin `/auth/me` identity preflight | `phase-6.2.1-preflight-admin-me.png` |
| Missing-token current-user response | `phase-6.2.1-tc-auth-011-no-token-401.png` |
| Expired-token response | `phase-6.2.1-tc-auth-013-expired-token-401.png` |
| Cross-employee read denial | `phase-6.2.1-tc-sec-004-cross-employee-read-403.png` |
| Cross-employee edit denial | `phase-6.2.1-tc-sec-004-cross-employee-edit-403.png` |
| Cross-employee comment denial | `phase-6.2.1-tc-sec-004-cross-employee-comment-403.png` |
| Oversized search validation | `phase-6.2.1-tc-sec-007-oversized-search-400.png` |
| Primary current-session cleanup | `phase-6.2.1-tc-tkt-031-primary-cleanup-200.png` |
| Second current-session cleanup | `phase-6.2.1-tc-tkt-031-second-cleanup-200.png` |
| Retry-After response headers | `phase-6.2.1-tc-sec-011-rate-limit-retry-after-headers.png` |
| Retry-After status/body/assertion view | `phase-6.2.1-tc-sec-011-rate-limit-429-result.png` |

### Existing screenshot files requiring handling

The following exact Phase 6 screenshots visibly contain JWTs and must not be committed unredacted:

- `phase-6-api-employee-login.png`
- `phase-6-api-admin-login.png`

The primary and second employee registration screenshots show assertions that a token exists, but their response bodies and raw tokens are not visible. They do not belong in the JWT-bearing list.

The following screenshots show user identity/internal IDs (redact those fields too):

- `phase-6-api-current-employee.png`
- `phase-6-api-expired-jwt.png`

`phase-6-postman-environment.png` shows blank credential fields and a masked invalid-token fixture, but exposes unrelated account/workspace and private panel content; crop or redact it before commit. Ticket operation/lifecycle response captures can expose test ticket IDs, user IDs, or comments; redact visible identifiers/content as appropriate. Do not alter or delete any current screenshot during this preparation task.

Treat JWT-bearing screenshots as exposure. Do not paste tokens into chat, issue trackers, or online tools. The API has no token revocation endpoint. If a captured token could still be live, determine its expiry privately; if uncertain, an authorized operator can invalidate all sessions for the isolated environment by privately rotating its JWT signing secret and restarting that isolated backend. This would invalidate every token signed by that key and require fresh local login values. Do not rotate credentials or change any environment file as part of this preparation step.

## H. Acceptance criteria

- `TC-AUTH-013` is run with an app-issued token that is unchanged and older than its `expiresIn`; response is 401 with safe error shape.
- `TC-AUTH-011` is captured separately with no Authorization header and returns 401.
- Primary and second employee `/auth/me` calls return 200, expected distinct IDs, and employee roles; admin `/auth/me` returns 200/admin.
- The primary ticket's creator matches `employee_id`, the second employee ID differs, and each `TC-SEC-004` request returns 403. The denied edit/comment do not alter the ticket.
- Oversized search is resolved to >100 characters and returns 400 for the length limit.
- Cleanup returns 200/`Ticket deleted.` only for both tickets created/tracked in this same session. The collection allowlist is never bypassed; old tickets are not assumed deleted.
- Rate-limit requests return 401 for attempts 1–5, 429 for attempt 6, and the captured 429 Headers view shows `Retry-After`. Report the header result as manually observed unless an assertion is later authorized and executed.
- New screenshots use the suggested names, are genuine, and redact credentials/tokens, account data, ticket IDs, and private UI before commit.
- Results are reported only after execution. The current developer-reported 69/69 count is not upgraded by this plan.

## I. Remaining limitations at preparation time

- No live corrective API request or screenshot was produced by Codex. The developer later supplied screenshots, reviewed in the Phase 6.3 addendum below.
- The saved Phase 6 screenshots show the development backend but do not establish that its database was isolated/disposable. Confirm the target privately before any future write request. This guide did not access Atlas, MongoDB, server environment files, or populated Postman values.
- Backend automated tests use in-memory models and do not prove real MongoDB CRUD, database indexes, or live concurrency. The lifecycle Postman contender requests are sequential.
- Rate limiting uses process-local memory. A restart resets the limiter; it does not provide cross-instance coordination. `Retry-After` is supported by the configured dependency path but still requires a live response check.
- Public test registrations persist because no user deletion endpoint exists. Only currently created and allowlisted tickets may be removed by this collection's cleanup requests.
- The current collection tests status/safe error shape for rate limiting but not the `Retry-After` header. Do not edit the collection or environment template until separately authorized.
- Phase 6.3 had not started when this guide was prepared.

## J. Phase 6.3 evidence reconciliation — 2026-12-22

The developer reports that the corrective Postman run is complete. Codex reviewed the current screenshot directory, request definitions and assertions in the existing Postman collection, and its blank environment template. No live API request, MongoDB access, source change, Postman edit, or screenshot modification was performed. The 78 current screenshot files and the detailed evidence table are recorded in [`API_TEST_REPORT.md`](API_TEST_REPORT.md).

| Finding | Current evidence | Status |
| --- | --- | --- |
| `TC-AUTH-011` missing-token request | `phase-6-api-no-token.png`: `GET /api/auth/me`, HTTP 401, generic Bearer-token error. | **Verified resolved** |
| `TC-AUTH-013` expired token | No current expired-token screenshot; `phase-6-api-expired-jwt.png` is absent. `phase-6-api-invalid-jwt.png` is malformed-token evidence. | **Unresolved** |
| `TC-SEC-004` read/edit/comment | Three current corrective captures each show HTTP 403 and generic permission-denied JSON; the collection maps all three to `second_employee_token` and `ticket_id`. | **Verified resolved** for the captured denial responses |
| `TC-SEC-004` no-mutation follow-up | Primary-user ticket read shows HTTP 200, existing edited title and an empty comments list. | **Partially verified**; no pre-check comparison or exact probe data is visible. |
| `TC-SEC-007` oversized search | Current response is HTTP 400 and states the value exceeds the 100-character maximum. | **Partially verified**; exact length and concrete resolved value are not shown. |
| `TC-TKT-031` primary and secondary cleanup | Both old cleanup captures show 200/body text, but the URL placeholders remain visibly unresolved. | **Unresolved**; current-session allowlist and actual deletion are not proven. |
| `TC-AUTH-014` / `TC-SEC-011` 429 | Current saved 429 capture shows HTTP 429 and generic rate-limit body. | **Verified resolved** for the 429 status only. |
| `TC-SEC-011` `Retry-After` | No current header screenshot and no corresponding collection assertion. | **Unresolved** |

No confirmed application defect is established. The earlier 200 for the purported expired token cannot be classified as an application defect because the current evidence does not establish that the submitted token was both correctly signed and expired. The old 401 ownership captures are superseded by the newer 403 captures. The old oversized-search finding is improved by an over-limit validation response, but the captured input length remains hidden. Cleanup is still unproven; preserve the collection's allowlist guard and do not infer deletion from a stale response panel.

Current evidence-security review found exposed JWTs in `phase-6-api-employee-login.png` and `phase-6-api-admin-login.png`; identity data in `phase-6-api-current-employee.png`, `phase-6-api-current-employee-corrected.png`, and `phase-6-corrective-second-employee-identity.png`; and record/user IDs or test content in the ticket response captures listed in the API report. All 78 captures show identifiable Postman account/workspace chrome. Do not commit these images until the exposed data is redacted. Treat the two displayed JWTs as exposed; privately confirm that their one-hour lifetime has elapsed or have an authorized operator rotate the signing key for the isolated test backend if either could still be live. No token values are reproduced here.

The checked-in Postman environment file is a blank template, not a populated export. `server/.env` and `client/.env` are ignored by Git and are not tracked. No actual developer-local Postman environment was opened or exported during this review. Database identity/isolation, live MongoDB CRUD, and database concurrency remain unverified.

## Phase 6.7.2 automated API parser regression note — 2026-12-22

A separate automated backend correction now verifies that JSON larger than the existing 100 KB Express body limit receives HTTP 413 with the safe generic error body and does not reach registration/model logic. This test runs through `createApp` with fake User-model doubles and is included in the latest 40-backend-test / 54-total automated baseline. It did not change or execute this Postman collection, create/delete test data, or resolve any Phase 6.3 manual evidence gap. The genuine expired-token screenshot, `Retry-After` header capture, guarded current-session cleanup proof, partial Postman evidence, and screenshot redaction remain pending as listed above.
