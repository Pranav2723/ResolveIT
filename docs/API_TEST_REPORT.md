# ResolveIT API Test Report — Phase 6.2 and Phase 6.3

## Phase 6.3 current evidence review — 2026-12-22

> **Submission note:** All Phase 6 screenshots are retained locally and excluded from this commit because the evidence set has not completed redaction review. Screenshot filenames below refer to local evidence only; no Phase 6 screenshot link points to a file in the submitted repository.

This section is the current evidence record. The Phase 6.2 request tables below preserve the original screenshots and findings; where their screenshot paths or conclusions differ from the current directory, this addendum takes precedence. The developer reports that corrective Postman testing was completed. Codex inspected the supplied screenshots, static Postman collection and blank environment template only; no requests were sent and no database was accessed.

The current directory contains **78 Phase 6 screenshots**. The original report counted 69; the current set includes corrective captures, while the former `phase-6-api-expired-jwt.png` file is now absent. No current screenshot establishes a genuine expired-token response or the `Retry-After` response header. The developer-reported **69/69** remains a report of the original execution and is not independently verified as a complete, corrected run.

| Test ID / check | Original finding | Corrective action | Expected result | Actual result in current evidence | Screenshot path | Verification status | Remaining limitation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-AUTH-011` | No screenshot for `GET /api/auth/me` without a token. | Capture the current-user request with Authorization absent. | 401 with generic safe error. | **401**, body says a valid Bearer token is required. | `phase-6-api-no-token.png` (local evidence retained outside this commit) | **Verified resolved** | Screenshot shows the response and request, but not the Postman test assertion pane. |
| `TC-AUTH-013` | Original evidence showed 200 instead of 401; token expiry provenance was unknown. | Use an unchanged backend-issued token only after its returned TTL has elapsed. | 401 for a genuinely expired token. | **No current expired-token evidence.** The malformed-token image is a different case. | No current screenshot. `phase-6-api-expired-jwt.png` is absent; `phase-6-api-invalid-jwt.png` (local evidence retained outside this commit) is malformed-token evidence only. | **Unresolved** | Cannot confirm token was validly signed and expired, or distinguish expiry from malformed/wrong-key input. |
| `TC-SEC-004` read | Original cross-employee read returned 401. | Use a valid second-employee token against the primary employee ticket. | 403 with safe permission error. | **403**, generic permission-denied body. | `phase-6-corrective-tc-sec-004-read-denied.png` (local evidence retained outside this commit) | **Verified resolved** | Request config is corroborated by the collection; screenshot keeps the token and ticket as variables, so their concrete values are intentionally not evidenced. |
| `TC-SEC-004` edit | Original cross-employee edit returned 401. | Use the same second employee and primary ticket. | 403 with safe permission error. | **403**, generic permission-denied body. | `phase-6-corrective-tc-sec-004-edit-denied.png` (local evidence retained outside this commit) | **Verified resolved** | A later primary-employee read supports no change; it does not expose before/after probe values. |
| `TC-SEC-004` comment | Original cross-employee comment returned 401. | Use the same second employee and primary ticket. | 403 with safe permission error. | **403**, generic permission-denied body. | `phase-6-corrective-tc-sec-004-comment-denied.png` (local evidence retained outside this commit) | **Verified resolved** | No comment-probe value is shown; current primary-ticket response has an empty comments list. |
| `TC-SEC-004` mutation check | No verified post-denial no-mutation check. | Reread the same ticket as the primary employee after denied edit/comment. | Title and comment state remain unchanged. | **200**; response shows the prior edited title and an empty comments list. | `phase-6-corrective-tc-sec-004-ticket-unchanged.png` (local evidence retained outside this commit) | **Partially verified** | Screenshot does not include a pre-denial snapshot or the exact denied edit/comment payload, so it cannot prove a before/after comparison. |
| `TC-SEC-007` oversized search | Variable appeared unresolved and response reported a too-small search. | Resolve the query variable to a harmless value longer than 100 characters. | 400 with the search-length validation detail. | **400**; validation body says the search string is too big for the 100-character maximum. | `phase-6-corrective-tc-sec-007-oversized-search.png` (local evidence retained outside this commit) | **Partially verified** | Error body demonstrates an over-limit value reached validation; exact submitted length and a visibly resolved concrete variable value are not shown. |
| `TC-TKT-031` primary cleanup | Ticket ID was unresolved; deletion was not proven. | Delete only the primary ticket created and allowlisted in the current collection run. | 200 and post-delete absence for that ticket. | Screenshot displays **200** and “Ticket deleted,” but the URL still visibly contains an unresolved `{{ticket_id}}` placeholder. | `phase-6-tc-tkt-031-delete-primary-ticket.png` (local evidence retained outside this commit) | **Unresolved** | Could be a stale response view; no current-session allowlist/ID resolution or post-delete absence check is evidenced. Do not assume the earlier ticket was deleted. |
| `TC-TKT-031` secondary cleanup | Second ticket ID was unresolved; deletion was not proven. | Delete only the second ticket created and allowlisted in the current run. | 200 and post-delete absence for that ticket. | Screenshot displays **200** and “Ticket deleted,” but the URL still visibly contains an unresolved `{{second_ticket_id}}` placeholder. | `phase-6-tc-tkt-031-delete-second-ticket.png` (local evidence retained outside this commit) | **Unresolved** | Same stale-response and allowlist limitations as primary cleanup. |
| `TC-AUTH-014` / `TC-SEC-011` limiter | 429 was visible; header evidence was missing. | Run the sixth login attempt after five failed attempts. | 429 rate-limit response. | **429**, generic rate-limit response body. | `phase-6-tc-auth-014-tc-sec-011-rate-limit-429.png` (local evidence retained outside this commit) | **Verified resolved** for 429 status | Screenshot does not show assertion results or response headers. |
| `TC-SEC-011` `Retry-After` | No screenshot or collection assertion for the response header. | Inspect and capture response headers from the rate-limited request. | `Retry-After` header is present. | **Not observed.** | No matching screenshot exists. | **Unresolved** | Header presence/value needs a fresh response Headers capture; current collection script checks 429/body only. |

**Status interpretation:** “Verified resolved” means the expected response is visible and the request definition agrees with the intended case. “Developer-reported resolved” is reserved for a specific case the developer says passed without sufficient screenshot support; none of the individual corrective findings above is placed in that category. “Partially verified” means the response supports the case but lacks a necessary value/comparison. “Unresolved” means current evidence is absent or inconclusive. The overall 69/69 total remains developer-reported only.

The table contains five verified-resolved checks, two partially verified checks, and four unresolved checks. These are evidence rows, not a new collection execution count.

### Current request configuration and provenance checks

- The collection's `TC-AUTH-013` request uses `Bearer {{expired_token}}` and skips when the variable is blank. That wiring is correct, but no current validly signed-and-expired token evidence exists. `phase-6-api-invalid-jwt.png` is the separate malformed-token case and does not establish expiry.
- `TC-AUTH-011` has no collection-level authorization and no request Authorization header; the no-token screenshot shows the expected 401.
- The three `TC-SEC-004` requests use `second_employee_token` and target `ticket_id`, with 403 assertions in the collection. Corrected captures each show 403 and a generic permission error. The second-employee `/auth/me` response is role `employee`; its visible user ID differs from the primary employee identity, and the primary ticket's `createdBy` matches the primary identity response. Raw IDs and token values are intentionally withheld. The collection configuration and these responses are consistent with the ownership contract.
- The corrected oversized-search response has the exact validation detail “Too big: expected string to have <=100 characters.” That confirms an over-limit input reached backend validation, although the screenshot does not expose the actual value/count.
- Cleanup screenshots still show unresolved placeholders. The collection code has a current-run allowlist guard; the screenshots do not establish that the guard passed with current-run IDs. No cleanup success is claimed.
- The 429 screenshot shows the status and body only. Neither screenshot inventory nor the collection assertions prove `Retry-After`.

### Current sensitive-evidence findings

Do not commit any current screenshot unredacted. Every current Phase 6 capture includes identifying Postman account/workspace chrome. Crop or redact that chrome across all 78 files. The following files also have specific response data to remove:

- **Exposed bearer JWTs and account identity:** `phase-6-api-employee-login.png`, `phase-6-api-admin-login.png`. Treat the tokens as exposed. They were shown with a one-hour lifetime in the captures, but do not rely on the displayed age alone; privately confirm expiry or have an authorized operator rotate the isolated backend signing key if any token could remain usable. Do not paste tokens into reports or chats.
- **User identity/internal IDs:** `phase-6-api-current-employee.png`, `phase-6-api-current-employee-corrected.png`, `phase-6-corrective-second-employee-identity.png`. Redact names, email addresses, and user IDs. `phase-6-api-expired-jwt.png` was previously cited but is absent now and cannot be redacted or used as evidence.
- **Ticket/user IDs and test content:** `phase-6-corrective-create-primary-ticket.png`, `phase-6-corrective-create-second-ticket.png`, `phase-6-corrective-tc-sec-004-ticket-unchanged.png`, `phase-6-tc-tkt-001-002-003-create-primary-ticket.png`, `phase-6-tc-tkt-001-create-second-ticket.png`, `phase-6-tc-tkt-011-admin-read-employee-ticket.png`, `phase-6-tc-tkt-011-read-own-ticket.png`, `phase-6-tc-tkt-013-admin-global-queue.png`, `phase-6-tc-tkt-013-list-own-tickets.png`, `phase-6-tc-tkt-014-edit-open-ticket.png`, `phase-6-tc-tkt-017-admin-edit-ticket.png`, `phase-6-tc-tkt-018-search-tickets.png`, `phase-6-tc-tkt-019-filter-by-status.png`, `phase-6-tc-tkt-020-021-filter-category-priority.png`, `phase-6-tc-tkt-022-bounded-pagination.png`, `phase-6-tc-tkt-023-comment-on-ticket.png`, `phase-6-tc-tkt-025-admin-add-comment.png`, `phase-6-tc-tkt-026-assign-second-employee.png`, `phase-6-tc-tkt-027-clear-assignment.png`, `phase-6-tc-life-001-open-to-in-progress.png`, `phase-6-tc-life-002-in-progress-to-resolved.png`, `phase-6-tc-life-002-resolve-again.png`, `phase-6-tc-life-003-resolved-to-closed.png`, `phase-6-tc-life-004-resolved-to-in-progress.png`, `phase-6-tc-life-005-repeat-closed-status.png`, `phase-6-tc-life-010-prepare-concurrency-01.png`, `phase-6-tc-life-010-prepare-concurrency-02.png`, and `phase-6-tc-life-010-sequential-stale-contender-01.png`. Redact generated IDs, user IDs, and ticket/comment text wherever visible. Other response captures still need the global account/workspace crop.
- **Private UI:** `phase-6-postman-environment.png` shows blank credential/token/ID fields, but includes unrelated private panel content and account/workspace chrome. Crop/redact before publication.

No plaintext password, MongoDB connection string, API key, or populated environment file was visible in the inspected evidence. The checked-in environment JSON has credential, token, and record-ID values blank; it retains an intentionally fixed malformed-token test fixture and is not a populated Postman export. This is a screenshot review, not proof that the developer's private local environment contains no secrets.

### Current readiness

Phase 6.3 documentation reconciliation is complete, but the evidence set is **not fully ready to certify the 69-request run as independently passed**. `TC-AUTH-013`, both `TC-TKT-031` cleanup results, and the `Retry-After` header remain unresolved; the no-mutation and exact oversized-input details are partially evidenced. No confirmed application defect is established by the reviewed material. Keep the original developer-reported 69/69 as a historical report, not an independently verified corrected total.

- **Execution date visible in supplied evidence:** 21 December 2026
- **Target reported by developer:** local development backend at `http://localhost:5001`
- **Collection:** [`ResolveIT.postman_collection.json`](postman/ResolveIT.postman_collection.json)
- **Environment template:** [`ResolveIT.postman_environment.json`](postman/ResolveIT.postman_environment.json)
- **Evidence directory:** [`screenshots/`](screenshots/)

## Executive summary

The developer reports that all **69/69 Postman requests** passed. Codex did not rerun the collection or connect to the backend or database. A review of the 69 supplied Phase 6 screenshot files found 68 request-result captures and one environment capture. In 61 request-result captures, the visible status and request context are consistent with the expected case. Five captures contradict or do not exercise the expected case, two cleanup captures are inconclusive, and the request for `/auth/me` without a token has no matching screenshot.

The evidence therefore does **not** support an independently verified 69/69 result. In particular, the expired-token capture displays 200 instead of 401; each of the three cross-employee ownership captures displays 401 instead of 403; and the oversized-search screenshot shows an unresolved variable and a response describing a too-small search value. The cleanup screenshots also show unresolved ticket-ID variables, so they do not establish that the disposable tickets were deleted.

No Phase 6 screenshot shows the `Retry-After` response header. The collection's sixth rate-limit request asserts HTTP 429 and a safe error body, but does not assert `Retry-After`. The six rate-limit response codes are visually consistent with five 401 responses followed by 429.

The report records developer-reported module totals separately from screenshot observations. Database CRUD, disposable database isolation, and real MongoDB concurrency are not independently verified by this report.

See [`CORRECTIVE_TESTING_GUIDE.md`](CORRECTIVE_TESTING_GUIDE.md) for the finding-by-finding analysis, safe variable preparation, corrective execution order, and acceptance criteria.

## Testing objectives

- Check that the prepared Postman collection covers health, authentication, employee and administrator ticket work, lifecycle, validation, authorization, rate limiting, and cleanup.
- Compare each expected HTTP status from the collection with the response code visible in the supplied screenshot, when a screenshot exists.
- Map every request to its test case ID and available evidence.
- Identify missing, ambiguous, incomplete, duplicate, or sensitive evidence.
- Keep developer-reported execution distinct from this read-only evidence review and from automated model-double tests.

## Test environment and method

The developer reports manual execution against the local development backend, using `http://localhost:5001` and the collection at `/api`. The saved environment JSON is a template with credential, token, and record-ID values blank. One screenshot of the Postman environment editor shows those fields blank, while also exposing unrelated account/workspace UI; see the redaction findings below.

The developer says a separately provisioned administrator account was used. The supplied material does not identify whether the MongoDB database behind the local backend was isolated or disposable. No database target was inferred from the health result. Do not describe these results as a disposable-database run or as real MongoDB CRUD verification without separate evidence.

Method: inspect the collection's expected status assertions, inspect all filenames under `docs/screenshots/phase-6*`, visually inspect the response evidence, and compare the visible code/body with the intended request. The test scripts in Postman were not rerun, and no application, database, or Atlas access was performed during this review. A visible response code supports only the shown status; it does not establish that every hidden Postman assertion passed.

## Module-wise execution results

| Collection folder | Requests | Developer-reported result | Evidence review |
| --- | ---: | ---: | --- |
| Health Check | 1 | 1/1 passed | 200 visible; the capture also shows three passed test assertions. |
| Authentication | 11 | 11/11 passed | One mismatch: expired token shows 200 vs expected 401. The no-token `/auth/me` request lacks its own screenshot. |
| Employee Ticket Operations | 10 | 10/10 passed | Visible status codes align with expected codes. Screenshots do not expose the assertion pane for most requests. |
| Administrator Ticket Operations | 7 | 7/7 passed | Visible status codes align with expected codes. |
| Ticket Lifecycle | 13 | 13/13 passed | Visible status codes align. Stale contenders are sequential and do not prove simultaneous concurrency. |
| Input Validation | 11 | 11/11 passed | One invalid/incomplete case: oversized-search variable is unresolved and the response says the search is too small. |
| Authorization and Security | 8 | 8/8 passed | Three ownership checks show 401 vs expected 403. CORS status is 204, but relevant response headers are not shown. |
| Rate Limiting | 6 | 6/6 passed | Five 401 codes then 429 are visible. `Retry-After` is not shown or asserted by the collection. |
| Test Data Cleanup | 2 | 2/2 passed | Both screenshots display 200, but unresolved ticket-ID placeholders prevent confirmation of the requests or cleanup. |
| **Total** | **69** | **69/69 reported passed** | **Not independently confirmed. 5 discrepancies/invalid cases, 2 inconclusive cleanup captures, and 1 missing request screenshot.** |

“Developer-reported result” reflects the supplied execution summary. “Evidence review” describes only what can be seen in the saved screenshots and the checked collection. It is not a new test execution.

## Individual request results and evidence mapping

Expected HTTP statuses below come from the Postman request test scripts. “Observed” is the code visible in the corresponding screenshot. A matching code is not proof that other response assertions passed. Screenshot paths are relative to `docs/` and all linked files exist.

### Health Check

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Health check — `TC-HEALTH-001` | 200 | 200 | `phase-6-api-health.png` (local evidence retained outside this commit) — visible 200; three Postman assertions show passed, including `database: connected`. This confirms the health response at capture time only. |

### Authentication

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Register primary employee — `TC-AUTH-001` | 201 | 201 | `phase-6-api-employee-registration.png` (local evidence retained outside this commit) — 201 and three passed assertions visible, including that a token exists; the response body and raw token are not visible in this capture. |
| Register second employee — `TC-AUTH-001` | 201 | 201 | `phase-6-api-second-employee-registration.png` (local evidence retained outside this commit) — status aligns; assertion details are not shown. |
| Duplicate employee registration — `TC-AUTH-002` | 409 | 409 | `phase-6-api-duplicate-registration.png` (local evidence retained outside this commit) — status aligns. |
| Login employee — `TC-AUTH-007` | 200 | 200 | `phase-6-api-employee-login.png` (local evidence retained outside this commit) — status aligns. **Contains a bearer JWT and account data; redact before commit.** |
| Login separately provisioned administrator — `TC-AUTH-008` | 200 | 200 | `phase-6-api-admin-login.png` (local evidence retained outside this commit) — status aligns. **Contains a bearer JWT and account data; redact before commit.** |
| Incorrect password — `TC-AUTH-009` | 401 | 401 | `phase-6-api-invalid-credentials.png` (local evidence retained outside this commit) — status aligns. |
| Unregistered email — `TC-AUTH-010` | 401 | 401 | `phase-6-api-unregistered-email.png` (local evidence retained outside this commit) — status aligns. |
| Read current employee — `TC-AUTH-018` | 200 | 200 | `phase-6-api-current-employee.png` (local evidence retained outside this commit) — status aligns. **Contains account identity and database ID; redact before commit.** |
| Current user without token — `TC-AUTH-011` | 401 | — | **No matching screenshot found.** `phase-6-tc-sec-001-ticket-list-without-token.png` (local evidence retained outside this commit) is a different `/tickets` request and cannot stand in for `/auth/me`. |
| Current user with malformed token — `TC-AUTH-012` | 401 | 401 | `phase-6-api-invalid-jwt.png` (local evidence retained outside this commit) — status aligns. |
| Current user with expired token — `TC-AUTH-013` | 401 | **200 in historical Phase 6.2 evidence** | The previously cited `phase-6-api-expired-jwt.png` is absent from the current directory. The earlier review recorded 200, but no current image supports that observation. The reason for the historical 200 was not established. |

### Employee Ticket Operations

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Create primary ticket — `TC-TKT-001`, `TC-TKT-002`, `TC-TKT-003` | 201 | 201 | `phase-6-tc-tkt-001-002-003-create-primary-ticket.png` (local evidence retained outside this commit) — status aligns. Response includes ticket/user identifiers. |
| Create second ticket — `TC-TKT-001` | 201 | 201 | `phase-6-tc-tkt-001-create-second-ticket.png` (local evidence retained outside this commit) — status aligns. |
| List own tickets — `TC-TKT-013` | 200 | 200 | `phase-6-tc-tkt-013-list-own-tickets.png` (local evidence retained outside this commit) — status aligns. |
| Read own ticket — `TC-TKT-011` | 200 | 200 | `phase-6-tc-tkt-011-read-own-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Edit own Open ticket — `TC-TKT-014` | 200 | 200 | `phase-6-tc-tkt-014-edit-open-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Comment on own ticket — `TC-TKT-023` | 201 | 201 | `phase-6-tc-tkt-023-comment-on-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Search own tickets — `TC-TKT-018` | 200 | 200 | `phase-6-tc-tkt-018-search-tickets.png` (local evidence retained outside this commit) — status aligns. |
| Filter own tickets by status — `TC-TKT-019` | 200 | 200 | `phase-6-tc-tkt-019-filter-by-status.png` (local evidence retained outside this commit) — status aligns. |
| Filter by category and priority — `TC-TKT-020`, `TC-TKT-021` | 200 | 200 | `phase-6-tc-tkt-020-021-filter-category-priority.png` (local evidence retained outside this commit) — status aligns. |
| Maximum bounded pagination — `TC-TKT-022` | 200 | 200 | `phase-6-tc-tkt-022-bounded-pagination.png` (local evidence retained outside this commit) — status aligns. |

### Administrator Ticket Operations

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| List global admin queue — `TC-TKT-013` | 200 | 200 | `phase-6-tc-tkt-013-admin-global-queue.png` (local evidence retained outside this commit) — status aligns. |
| Read employee ticket as admin — `TC-TKT-011` | 200 | 200 | `phase-6-tc-tkt-011-admin-read-employee-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Edit ticket as admin — `TC-TKT-017` | 200 | 200 | `phase-6-tc-tkt-017-admin-edit-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Add admin comment — `TC-TKT-025` | 201 | 201 | `phase-6-tc-tkt-025-admin-add-comment.png` (local evidence retained outside this commit) — status aligns. |
| Assign ticket — `TC-TKT-026` | 200 | 200 | `phase-6-tc-tkt-026-assign-second-employee.png` (local evidence retained outside this commit) — status aligns. |
| Clear assignment — `TC-TKT-027` | 200 | 200 | `phase-6-tc-tkt-027-clear-assignment.png` (local evidence retained outside this commit) — status aligns. |
| Reject nonexistent assignee — `TC-TKT-028` | 404 | 404 | `phase-6-tc-tkt-028-reject-nonexistent-assignee.png` (local evidence retained outside this commit) — status aligns. |

### Ticket Lifecycle

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Open → In Progress — `TC-LIFE-001` | 200 | 200 | `phase-6-tc-life-001-open-to-in-progress.png` (local evidence retained outside this commit) — status aligns. |
| In Progress → Resolved — `TC-LIFE-002` | 200 | 200 | `phase-6-tc-life-002-in-progress-to-resolved.png` (local evidence retained outside this commit) — status aligns. |
| Resolved → In Progress — `TC-LIFE-004` | 200 | 200 | `phase-6-tc-life-004-resolved-to-in-progress.png` (local evidence retained outside this commit) — status aligns. |
| In Progress → Resolved again — `TC-LIFE-002` | 200 | 200 | `phase-6-tc-life-002-resolve-again.png` (local evidence retained outside this commit) — status aligns. |
| Resolved → Closed — `TC-LIFE-003` | 200 | 200 | `phase-6-tc-life-003-resolved-to-closed.png` (local evidence retained outside this commit) — status aligns. |
| Repeat current Closed status — `TC-LIFE-005` | 200 | 200 | `phase-6-tc-life-005-repeat-closed-status.png` (local evidence retained outside this commit) — status aligns. |
| Reject Open → Closed — `TC-LIFE-006` | 409 | 409 | `phase-6-tc-life-006-reject-open-to-closed.png` (local evidence retained outside this commit) — status aligns. |
| Employee status update denied — `TC-LIFE-008` | 403 | 403 | `phase-6-tc-life-008-reject-employee-status-update.png` (local evidence retained outside this commit) — status aligns. |
| Invalid status enum — `TC-LIFE-009` | 400 | 400 | `phase-6-tc-life-009-invalid-status-enum.png` (local evidence retained outside this commit) — status aligns. |
| Prepare concurrency ticket: Open → In Progress — `TC-LIFE-010` | 200 | 200 | `phase-6-tc-life-010-prepare-concurrency-01.png` (local evidence retained outside this commit) — status aligns. |
| Prepare concurrency ticket: In Progress → Resolved — `TC-LIFE-010` | 200 | 200 | `phase-6-tc-life-010-prepare-concurrency-02.png` (local evidence retained outside this commit) — status aligns. |
| Sequential stale contender A → Closed — `TC-LIFE-010` | 200 | 200 | `phase-6-tc-life-010-sequential-stale-contender-01.png` (local evidence retained outside this commit) — status aligns. |
| Sequential stale contender B → In Progress — `TC-LIFE-010` | 409 | 409 | `phase-6-tc-life-010-sequential-stale-contender-02.png` (local evidence retained outside this commit) — status aligns. The pair is sequential; it does not establish a simultaneous race against MongoDB. |

### Input Validation

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Invalid registration email — `TC-AUTH-003` | 400 | 400 | `phase-6-tc-auth-003-invalid-registration.png` (local evidence retained outside this commit) — status aligns. |
| Short registration password — `TC-AUTH-004` | 400 | 400 | `phase-6-tc-auth-004-short-password.png` (local evidence retained outside this commit) — status aligns. |
| Missing required password — `TC-AUTH-005` | 400 | 400 | `phase-6-tc-auth-005-missing-required-fields.png` (local evidence retained outside this commit) — status aligns. |
| Public admin role rejected — `TC-AUTH-006` | 400 | 400 | `phase-6-tc-auth-006-reject-public-admin-role.png` (local evidence retained outside this commit) — status aligns. |
| Invalid ticket fields — `TC-TKT-004`, `TC-TKT-008`, `TC-TKT-009` | 400 | 400 | `phase-6-tc-tkt-004-008-invalid-ticket-input.png` (local evidence retained outside this commit) — status aligns. |
| Ticket mass assignment rejected — `TC-TKT-010` | 400 | 400 | `phase-6-tc-tkt-010-reject-mass-assignment.png` (local evidence retained outside this commit) — status aligns. |
| Invalid ticket ObjectId — `TC-TKT-029` | 400 | 400 | `phase-6-tc-tkt-029-invalid-objectid.png` (local evidence retained outside this commit) — status aligns. |
| Nonexistent ticket — `TC-TKT-030` | 404 | 404 | `phase-6-tc-tkt-030-nonexistent-ticket.png` (local evidence retained outside this commit) — status aligns. |
| Over-limit pagination / NoSQL operator — `TC-TKT-022`, `TC-SEC-007` | 400 | 400 | `phase-6-tc-tkt-022-sec-007-invalid-pagination.png` (local evidence retained outside this commit) — status aligns. |
| Oversized search — `TC-SEC-007` | 400 | 400 | `phase-6-tc-sec-007-oversized-search.png` (local evidence retained outside this commit) — **not a valid verification of the intended case**: the URL shows unresolved `{{oversized_search}}`, and the response describes a too-small search value. The HTTP code alone does not demonstrate the >100-character boundary. |
| Whitespace-only comment — `TC-TKT-023` | 400 | 400 | `phase-6-tc-tkt-023-reject-whitespace-comment.png` (local evidence retained outside this commit) — status aligns. |

### Authorization and Security

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Ticket list without token — `TC-SEC-001` | 401 | 401 | `phase-6-tc-sec-001-ticket-list-without-token.png` (local evidence retained outside this commit) — status aligns; this is not the missing-token `/auth/me` case. |
| Ticket detail with malformed token — `TC-SEC-002` | 401 | 401 | `phase-6-tc-sec-002-ticket-detail-malformed-token.png` (local evidence retained outside this commit) — status aligns. |
| Second employee cannot read primary ticket — `TC-SEC-004` | 403 | **401** | `phase-6-tc-sec-004-deny-cross-employee-read.png` (local evidence retained outside this commit) — authentication failed before ownership authorization could be verified. |
| Second employee cannot edit primary ticket — `TC-SEC-004` | 403 | **401** | `phase-6-tc-sec-004-deny-cross-employee-edit.png` (local evidence retained outside this commit) — authentication failed before ownership authorization could be verified. |
| Second employee cannot comment on primary ticket — `TC-SEC-004` | 403 | **401** | `phase-6-tc-sec-004-deny-cross-employee-comment.png` (local evidence retained outside this commit) — authentication failed before ownership authorization could be verified. |
| Employee cannot assign ticket — `TC-SEC-003` | 403 | 403 | `phase-6-tc-sec-003-deny-admin-only-update.png` (local evidence retained outside this commit) — status aligns. |
| Employee cannot delete ticket — `TC-SEC-003` | 403 | 403 | `phase-6-tc-sec-003-deny-employee-delete.png` (local evidence retained outside this commit) — status aligns. |
| CORS preflight from unapproved origin — `TC-SEC-010` | 204 | 204 | `phase-6-tc-sec-010-cors-preflight-security.png` (local evidence retained outside this commit) — status aligns; the response headers needed to inspect CORS policy are not visible. |

### Rate Limiting

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Login limiter attempt 1 — `TC-AUTH-014`, `TC-SEC-011` | 401 | 401 | `phase-6-tc-auth-014-tc-sec-011-attempt-01.png` (local evidence retained outside this commit) — status aligns. |
| Login limiter attempt 2 — `TC-AUTH-014`, `TC-SEC-011` | 401 | 401 | `phase-6-tc-auth-014-tc-sec-011-attempt-02.png` (local evidence retained outside this commit) — status aligns. |
| Login limiter attempt 3 — `TC-AUTH-014`, `TC-SEC-011` | 401 | 401 | `phase-6-tc-auth-014-tc-sec-011-attempt-03.png` (local evidence retained outside this commit) — status aligns. |
| Login limiter attempt 4 — `TC-AUTH-014`, `TC-SEC-011` | 401 | 401 | `phase-6-tc-auth-014-tc-sec-011-attempt-04.png` (local evidence retained outside this commit) — status aligns. |
| Login limiter attempt 5 — `TC-AUTH-014`, `TC-SEC-011` | 401 | 401 | `phase-6-tc-auth-014-tc-sec-011-attempt-05.png` (local evidence retained outside this commit) — status aligns. |
| Login limiter attempt 6 — `TC-AUTH-014`, `TC-SEC-011` | 429 | 429 | `phase-6-tc-auth-014-tc-sec-011-rate-limit-429.png` (local evidence retained outside this commit) — status aligns. Body is visible; response headers and Postman assertion results are not. No screenshot shows `Retry-After`, and the collection script does not assert that header. |

### Test Data Cleanup

| Request / test case | Expected | Observed | Evidence and review |
| --- | ---: | ---: | --- |
| Delete primary session ticket — `TC-TKT-031` | 200 | 200 displayed | `phase-6-tc-tkt-031-delete-primary-ticket.png` (local evidence retained outside this commit) — URL contains an unresolved ticket-ID placeholder; response says “Ticket deleted,” but request execution and deletion cannot be confirmed from this capture. |
| Delete second session ticket — `TC-TKT-031` | 200 | 200 displayed | `phase-6-tc-tkt-031-delete-second-ticket.png` (local evidence retained outside this commit) — same unresolved-placeholder limitation. |

## Authentication, authorization, validation, and lifecycle findings

- Registration, duplicate registration, employee/admin login, wrong credentials, unknown email, and malformed-token captures show their expected status codes. The primary employee registration capture visibly shows its Postman assertions passed and confirms employee role/token existence, but it does not display the response body or raw token.
- `TC-AUTH-013` is contradicted by its capture (200 vs 401). The screenshot also shows a populated user response, so it cannot demonstrate expired-token rejection.
- The three `TC-SEC-004` ownership checks stop at 401 in the supplied captures, not the expected 403. They do not establish cross-user ownership enforcement because the request did not reach a successful authenticated ownership check.
- Ticket input and status validation screenshots show the expected status codes except for the oversized-search setup issue described above.
- Lifecycle status codes align with the collection. The stale-state pair is explicitly sequential; it checks the current state after the first request, not a simultaneous race or database-level atomicity.
- API screenshots do not establish all frontend/manual workflows. This report covers the Postman collection only.

## Test data and cleanup

The collection registers two employees and creates two tickets. The collection has no user cleanup endpoint, so registration records may remain in the target database. The user-provided evidence does not establish which database received the requests or prove that it was isolated/disposable. The two ticket cleanup screenshots are inconclusive because their ticket-ID placeholders are unresolved. Do not claim successful cleanup from the visible response text alone.

## Screenshot inventory and sensitivity review

At the time of the original Phase 6.2 review there were **69** `phase-6*` files: **68 request-result captures** and **one environment capture**. The current directory has 78 files, addressed in the Phase 6.3 addendum above. The original screenshot count is historical. The current `TC-AUTH-011` capture is `phase-6-api-no-token.png`; the expired-token file previously cited is absent. No filename or inspected capture documents the `Retry-After` header.

**Do not commit the following unredacted screenshots:**

- `phase-6-api-employee-login.png` (local evidence retained outside this commit) and `phase-6-api-admin-login.png` (local evidence retained outside this commit) visibly show bearer JWTs and account identity data. Treat these JWTs as exposed secrets; redact them from the images and invalidate/rotate them if still usable. The primary and second employee registration captures show token-existence assertions, but their response bodies and raw tokens are not visible.
- `phase-6-api-current-employee.png` (local evidence retained outside this commit) shows account identity and an internal user ID. The current corrective employee identity captures are listed in the Phase 6.3 addendum. The previously cited expired-JWT image is no longer present.
- Ticket response screenshots show generated ticket/user IDs and some test content. Redact record IDs and any identifiable comment or account content before committing those files. This applies to the linked create, read, list, edit, comment, assignment, and lifecycle captures in the tables above where response bodies are visible.
- `phase-6-postman-environment.png` (local evidence retained outside this commit) does not show plaintext passwords or database credentials; its credential fields are blank and the invalid-token fixture is masked. It does show account/workspace UI and unrelated private panel content. Crop or redact that UI before commit.

No plaintext password or MongoDB connection string was legible in the inspected Phase 6.2 screenshots. This does not make the JWT-bearing screenshots safe to commit. The environment JSON has blank credential/token/record-ID fields and documented local URLs, plus a fixed malformed-token fixture; it is a template, not the developer's populated local environment.

## Automated test limitations

The previously reported repository suite (39 backend tests and 14 frontend helper tests) uses in-memory model doubles and loopback listeners. It does not establish MongoDB CRUD, live index behavior, real database concurrency, rendered React behavior, or live frontend-to-backend integration. The Postman run is developer-reported manual API activity; this evidence review does not repeat it. Neither source type proves a real MongoDB integration run.

## Follow-up recorded in the original Phase 6.2 review (historical)

1. Re-run `TC-AUTH-013` with a known expired JWT and capture the expected 401; redact response and request data.
2. Re-run each `TC-SEC-004` request with a valid second-employee JWT and capture the expected 403.
3. Populate `oversized_search` with a harmless value longer than the documented limit, send the request, and verify the correct boundary error rather than an unresolved variable/short-input response.
4. Re-run cleanup with the two tracked session ticket IDs resolved; verify both records are absent afterward without exposing the IDs in committed evidence.
5. Capture response headers for the 429 case and add an explicit Postman assertion for the required `Retry-After` behavior if that header is part of the requirement.
6. Capture `TC-AUTH-011` separately. Review and redact all JWT, account, ticket ID, and private UI content before adding evidence to Git.
7. Record the target database's safe label and isolation status without recording credentials or its connection string.

## Phase 6.7.2 automated oversized-JSON regression — 2026-12-22

This later automated regression record is separate from the Phase 6.2/6.3 Postman evidence above. It does not resolve or upgrade the developer-reported Postman total.

| Check | Method | Actual result | Verification |
| --- | --- | --- | --- |
| Oversized JSON request | Backend test sends valid JSON with a 110 KB name through `createApp` to `POST /api/auth/register`, exceeding the unchanged Express `100kb` parser limit. | **HTTP 413** with exactly `{ "error": { "message": "Request body is too large." } }`. The response does not echo a sentinel from the submitted body. | Automated backend regression passed. |
| Business logic boundary | The test wraps fake user-model `findOne` and `create` methods with call counters. | **0 model calls**; the request is rejected by body parsing before registration logic or database operations. | Automated backend regression passed. |
| Broader regression | `npm test` at the repository root. | **54 passed, 0 failed, 0 skipped**: 40 backend and 14 frontend tests. | Executed in the targeted correction checkpoint. |
| Frontend/build/syntax | `npm --prefix client test`, `npm --prefix client run build`, and JavaScript syntax checks. | Frontend **14/14 passed**; Vite production build and syntax checks passed. | Executed in the targeted correction checkpoint. |

The backend suite uses in-memory model doubles and temporary loopback listeners. This confirms parser/error handling through the composed Express app; it is not live MongoDB integration. It does not establish live CRUD, index behavior, or database concurrency. The automated suite also includes correctly signed expired JWT rejection and a 101-character ticket search returning HTTP 400; neither is a replacement for the still-missing manual Postman expiry screenshot or exact request evidence.

The implementation preserves the 100 KB body limit and maps the specific body-parser `entity.too.large` condition to HTTP 413. It returns the standard safe error shape and does not treat the client limit violation as an unhandled 500 or log it through the generic unhandled-server-error path. No Postman collection, environment, screenshot, or database was modified or used for this regression.

### Phase 6.8 submission evidence status

Still pending: a genuine expired-JWT manual screenshot, a `Retry-After` response-header capture, proof of guarded current-session ticket cleanup, resolution of remaining partial Postman evidence, redaction of Phase 6 screenshots, and a repository-wide sensitive-information audit. The current Postman 69/69 corrected run is not independently verified. These evidence and repository-submission checks remain separate from the verified 54 automated tests.
