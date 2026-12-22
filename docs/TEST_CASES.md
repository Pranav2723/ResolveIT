# ResolveIT Detailed Test Cases — Phase 6.1

- **Project:** ResolveIT — IT Helpdesk Ticket Management System
- **Baseline:** Phase 5 commit `8abea2`; test preparation checkpoint.
- **Status:** Passed reflects only the explicitly described existing automated or prior developer-reported evidence. Not Executed means no Phase 6.1 manual/live run. There are no Phase 6.1 failures because no live cases were executed; this does not mean all scenarios pass.

> **Phase 6.2 update:** The status fields below preserve the Phase 6.1 preparation baseline. The developer later reported executing the Postman collection (69/69 passed). Current request-by-request reported outcomes, expected/observed codes, screenshot mappings, and evidence discrepancies are recorded in [`API_TEST_REPORT.md`](API_TEST_REPORT.md). Do not read the historical Phase 6.1 statuses below as current Phase 6.2 results.

> **Phase 6.3 update:** Corrective screenshots were reviewed on 22 December 2026. Current evidence verifies `TC-AUTH-011` (401), the three `TC-SEC-004` denials (403), and the rate-limit 429 status. The oversized-search response is 400 with the over-limit detail but its concrete input length is not visible; the no-mutation check is partial. `TC-AUTH-013` expired-token response, both `TC-TKT-031` cleanup operations, and `Retry-After` remain unresolved. The historical 69/69 report is not independently verified as a corrected full run. Detailed mappings, actual results, and redaction requirements are in the current Phase 6.3 section of [`API_TEST_REPORT.md`](API_TEST_REPORT.md).

> **Phase 6.7.2 automated regression update:** One security/error-handling case was added for valid JSON exceeding the 100 KB parser limit. The automated test passes with HTTP 413, the generic safe error shape, no request-body echo, and zero User-model calls. The current catalog therefore contains 100 cases; this does not mean 100 live/manual cases passed. The latest suite result is 40 backend + 14 frontend = 54 automated tests passed, 0 failed, 0 skipped. Postman evidence gaps above remain open.

Every case records all requested fields. Automated test doubles are not live MongoDB; screenshot filenames marked planned are not existing evidence.

## Case counts by module

| Module | Total | Passed from existing evidence | Not Executed |
| --- | ---: | ---: | ---: |
| Health | 1 | 1 | 0 |
| Authentication | 18 | 13 | 5 |
| Ticket Management | 32 | 29 | 3 |
| Ticket Lifecycle | 10 | 10 | 0 |
| Frontend | 21 | 2 | 19 |
| Security | 18 | 13 | 5 |
| **Total** | **100** | **68** | **32** |

## Shared safeguards

- Do not send live requests until the developer approves a disposable local environment. Keep real passwords/tokens/email values only in a local Postman environment.
- The Postman collection reset request clears its session ticket-ID allowlist. Cleanup only sends DELETE for IDs created and captured in that session. There is no user-delete endpoint; do not delete existing accounts.
- Future screenshots must be genuine, redacted, and saved only after the corresponding test is executed. No screenshot is claimed by these cases.

## Health

### TC-HEALTH-001 — API health check

- **Test case ID:** `TC-HEALTH-001`
- **Module:** Health
- **Test scenario:** Check service and database connectivity through the health endpoint
- **Preconditions:** For historical evidence, the developer had started the backend with MongoDB connected. Future Phase 6 rerun requires the approved disposable local target; no live request was sent in Phase 6.1.
- **Test data:** `GET /api/health`; no credentials or request body.
- **Execution steps:** 1. Run the collection Health Check request. 2. Inspect HTTP status and response fields `status` and `database`. 3. Record target and response without including credentials.
- **Expected result:** HTTP 200 with `status: "ok"` and `database: "connected"` for a connected database; a degraded 503 means stop before write requests.
- **Actual result:** Developer-reported earlier manual verification returned HTTP 200, `status: ok`, and `database: connected`; not repeated during Phase 6.1.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No Phase 6 screenshot captured; historical Phase 2 health evidence remains at `docs/screenshots/phase-2-health-check.png`.

## Authentication

### TC-AUTH-001 — Successful employee registration

- **Test case ID:** `TC-AUTH-001`
- **Module:** Authentication
- **Test scenario:** Successful employee registration
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Unique disposable name/email; password 12–72 UTF-8 bytes; POST /api/auth/register.
- **Execution steps:** 1. Run `TC-AUTH-001` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 201; employee user and Bearer token returned; no password/hash in response.
- **Actual result:** Automated `registration creates an employee and never returns the password hash` passed with fake User model.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-002 — Duplicate email registration

- **Test case ID:** `TC-AUTH-002`
- **Module:** Authentication
- **Test scenario:** Duplicate email registration
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Repeat registration with same normalized email.
- **Execution steps:** 1. Run `TC-AUTH-002` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 409 safe duplicate-email error; no database detail.
- **Actual result:** Automated duplicate-email registration test passed; duplicate-key race is simulated.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-003 — Invalid email

- **Test case ID:** `TC-AUTH-003`
- **Module:** Authentication
- **Test scenario:** Invalid email
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Registration email `not-an-email`; other fields valid.
- **Execution steps:** 1. Run `TC-AUTH-003` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation error; no user created.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-AUTH-004 — Invalid password

- **Test case ID:** `TC-AUTH-004`
- **Module:** Authentication
- **Test scenario:** Invalid password
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Valid email/name with password under 12 characters.
- **Execution steps:** 1. Run `TC-AUTH-004` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation error; no user created.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-AUTH-005 — Missing required fields

- **Test case ID:** `TC-AUTH-005`
- **Module:** Authentication
- **Test scenario:** Missing required fields
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Omit name, email, or password in separate requests.
- **Execution steps:** 1. Run `TC-AUTH-005` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Each incomplete request returns 400.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-AUTH-006 — Unauthorized admin registration attempt

- **Test case ID:** `TC-AUTH-006`
- **Module:** Authentication
- **Test scenario:** Unauthorized admin registration attempt
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Valid registration payload with `role: admin`.
- **Execution steps:** 1. Run `TC-AUTH-006` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400; no privileged account created.
- **Actual result:** Automated `registration rejects a client-supplied privileged role` passed.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-007 — Successful employee login

- **Test case ID:** `TC-AUTH-007`
- **Module:** Authentication
- **Test scenario:** Successful employee login
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Login with valid disposable employee credentials.
- **Execution steps:** 1. Run `TC-AUTH-007` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; employee public fields and token; no hash.
- **Actual result:** Automated correct-password login test passed with fake User model.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-008 — Successful admin login

- **Test case ID:** `TC-AUTH-008`
- **Module:** Authentication
- **Test scenario:** Successful admin login
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Login with separately provisioned disposable admin credentials.
- **Execution steps:** 1. Run `TC-AUTH-008` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; public role is admin; token can call admin endpoint.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-AUTH-009 — Incorrect password

- **Test case ID:** `TC-AUTH-009`
- **Module:** Authentication
- **Test scenario:** Incorrect password
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Known disposable email with wrong password.
- **Execution steps:** 1. Run `TC-AUTH-009` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 generic `Invalid email or password.`.
- **Actual result:** Automated incorrect-password test passed; generic 401 asserted.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-010 — Unregistered email

- **Test case ID:** `TC-AUTH-010`
- **Module:** Authentication
- **Test scenario:** Unregistered email
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Unknown disposable email and valid-shaped password.
- **Execution steps:** 1. Run `TC-AUTH-010` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 same generic message as incorrect password.
- **Actual result:** Automated known/unknown email test passed; same generic 401 and bcrypt path asserted.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-011 — Missing JWT

- **Test case ID:** `TC-AUTH-011`
- **Module:** Authentication
- **Test scenario:** Missing JWT
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** GET /api/auth/me without Authorization header.
- **Execution steps:** 1. Run `TC-AUTH-011` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 safe Bearer-token-required response.
- **Actual result:** Automated missing/malformed/expired token test passed.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-012 — Invalid JWT

- **Test case ID:** `TC-AUTH-012`
- **Module:** Authentication
- **Test scenario:** Invalid JWT
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Malformed, unsigned, tampered, wrong algorithm/key/claims token.
- **Execution steps:** 1. Run `TC-AUTH-012` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 generic invalid/expired token; no verifier detail.
- **Actual result:** Automated JWT rejection matrix passed in isolated test app.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-013 — Expired JWT

- **Test case ID:** `TC-AUTH-013`
- **Module:** Authentication
- **Test scenario:** Expired JWT
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** GET /api/auth/me with expired test token.
- **Execution steps:** 1. Run `TC-AUTH-013` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 generic invalid/expired token.
- **Actual result:** Automated expired-token case passed in isolated test app.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-014 — Authentication rate limiting

- **Test case ID:** `TC-AUTH-014`
- **Module:** Authentication
- **Test scenario:** Authentication rate limiting
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Six login attempts from one IP within 15 minutes.
- **Execution steps:** 1. Run `TC-AUTH-014` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Attempts 1–5 return 401; attempt 6 returns 429.
- **Actual result:** Automated rate-limit test passes with five 401 attempts then 429 in fake app.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-015 — Logout

- **Test case ID:** `TC-AUTH-015`
- **Module:** Authentication
- **Test scenario:** Logout
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Use frontend logout control and reload protected route.
- **Execution steps:** 1. Run `TC-AUTH-015` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** In-memory session clears and protected route returns to login; no server logout endpoint.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-AUTH-016 — Protected route access

- **Test case ID:** `TC-AUTH-016`
- **Module:** Authentication
- **Test scenario:** Protected route access
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Open protected employee route signed out, then signed in as employee.
- **Execution steps:** 1. Run `TC-AUTH-016` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Signed-out user goes to login; employee reaches employee route.
- **Actual result:** Frontend route helper tests cover missing session and employee access; not browser rendering.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-017 — Employee access to administrator routes

- **Test case ID:** `TC-AUTH-017`
- **Module:** Authentication
- **Test scenario:** Employee access to administrator routes
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** Employee opens admin route and calls admin-only API action.
- **Execution steps:** 1. Run `TC-AUTH-017` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** UI helper redirects; API returns 403.
- **Actual result:** Frontend role helper and backend role middleware test cover employee denial; no live route run.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-AUTH-018 — Current-user response excludes password hash

- **Test case ID:** `TC-AUTH-018`
- **Module:** Authentication
- **Test scenario:** Current-user response excludes password hash
- **Preconditions:** Use isolated auth test app for automated evidence. Future manual run requires disposable account and local Postman environment; no live authentication request was sent in Phase 6.1.
- **Test data:** GET /api/auth/me with valid isolated test token.
- **Execution steps:** 1. Run `TC-AUTH-018` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 public user response without passwordHash or password.
- **Actual result:** Automated auth response test asserts passwordHash exclusion.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

## Ticket Management

### TC-TKT-001 — Successful ticket creation

- **Test case ID:** `TC-TKT-001`
- **Module:** Ticket Management
- **Test scenario:** Successful ticket creation
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Employee creates valid title/description/category/priority.
- **Execution steps:** 1. Run `TC-TKT-001` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 201 ticket; authenticated user is creator; assignee null.
- **Actual result:** Automated ticket create test asserts 201, authenticated ownership and safe response against fake model.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-002 — New ticket default status

- **Test case ID:** `TC-TKT-002`
- **Module:** Ticket Management
- **Test scenario:** New ticket default status
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Create without sending status.
- **Execution steps:** 1. Run `TC-TKT-002` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Returned status is exactly Open.
- **Actual result:** Same automated creation test asserts default Open.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-003 — Server-generated ticket ID

- **Test case ID:** `TC-TKT-003`
- **Module:** Ticket Management
- **Test scenario:** Server-generated ticket ID
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Create without ticketId; inspect response identifier.
- **Execution steps:** 1. Run `TC-TKT-003` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Server returns generated RIT- UUID-style ticketId; client cannot supply it.
- **Actual result:** Phase 2 development log records model smoke check for generated public ticket ID; current API suite does not assert format and live uniqueness is unverified.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-004 — Empty title

- **Test case ID:** `TC-TKT-004`
- **Module:** Ticket Management
- **Test scenario:** Empty title
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit empty and whitespace-only title values.
- **Execution steps:** 1. Run `TC-TKT-004` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400; no ticket created.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-TKT-005 — Title length boundaries

- **Test case ID:** `TC-TKT-005`
- **Module:** Ticket Management
- **Test scenario:** Title length boundaries
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit trimmed lengths 2, 3, 120, 121.
- **Execution steps:** 1. Run `TC-TKT-005` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 2/121 rejected; 3/120 accepted.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-TKT-006 — Description length boundaries

- **Test case ID:** `TC-TKT-006`
- **Module:** Ticket Management
- **Test scenario:** Description length boundaries
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit trimmed lengths 9, 10, 5000, 5001.
- **Execution steps:** 1. Run `TC-TKT-006` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 9/5001 rejected; 10/5000 accepted.
- **Actual result:** Frontend validation helper checks trimmed 10/5000 bounds and 5001 rejection; backend boundary test not run.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-007 — Whitespace-only description

- **Test case ID:** `TC-TKT-007`
- **Module:** Ticket Management
- **Test scenario:** Whitespace-only description
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit description containing only spaces.
- **Execution steps:** 1. Run `TC-TKT-007` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 on API; client helper rejects after trim.
- **Actual result:** Frontend validation helper rejects whitespace-only description; no live API test.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-008 — Invalid category

- **Test case ID:** `TC-TKT-008`
- **Module:** Ticket Management
- **Test scenario:** Invalid category
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit category outside schema enum.
- **Execution steps:** 1. Run `TC-TKT-008` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation response.
- **Actual result:** Automated invalid create payload returns 400 for invalid category.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-009 — Invalid priority

- **Test case ID:** `TC-TKT-009`
- **Module:** Ticket Management
- **Test scenario:** Invalid priority
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Submit priority `Urgent`.
- **Execution steps:** 1. Run `TC-TKT-009` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation response.
- **Actual result:** Automated priority test returns 400 for `Urgent`.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-010 — Mass assignment

- **Test case ID:** `TC-TKT-010`
- **Module:** Ticket Management
- **Test scenario:** Mass assignment
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Attempt to set status, creator, ticketId, assignee, or comments through create/update.
- **Execution steps:** 1. Run `TC-TKT-010` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Strict request validation rejects fields; protected values unchanged.
- **Actual result:** Automated create/update tests reject protected fields in fake API app.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-011 — Employee retrieves own ticket

- **Test case ID:** `TC-TKT-011`
- **Module:** Ticket Management
- **Test scenario:** Employee retrieves own ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** GET ticket created by authenticated employee.
- **Execution steps:** 1. Run `TC-TKT-011` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 with safe ticket object.
- **Actual result:** Automated owner ticket read returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-012 — Employee cannot retrieve another employee ticket

- **Test case ID:** `TC-TKT-012`
- **Module:** Ticket Management
- **Test scenario:** Employee cannot retrieve another employee ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** GET ticket owned by second employee.
- **Execution steps:** 1. Run `TC-TKT-012` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; ticket details not returned.
- **Actual result:** Automated cross-owner read returns 403.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-013 — Employee ticket list is owner-scoped

- **Test case ID:** `TC-TKT-013`
- **Module:** Ticket Management
- **Test scenario:** Employee ticket list is owner-scoped
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** List with records belonging to multiple users.
- **Execution steps:** 1. Run `TC-TKT-013` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Only own tickets and scoped pagination totals.
- **Actual result:** Automated list test asserts employee scoping and pagination totals.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-014 — Employee edits own Open ticket

- **Test case ID:** `TC-TKT-014`
- **Module:** Ticket Management
- **Test scenario:** Employee edits own Open ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH a permitted core field on owned Open ticket.
- **Execution steps:** 1. Run `TC-TKT-014` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 updated ticket.
- **Actual result:** Automated own Open edit returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-015 — Employee cannot edit another employee ticket

- **Test case ID:** `TC-TKT-015`
- **Module:** Ticket Management
- **Test scenario:** Employee cannot edit another employee ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH ticket owned by second employee.
- **Execution steps:** 1. Run `TC-TKT-015` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; ticket unchanged.
- **Actual result:** Automated cross-owner edit returns 403.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-016 — Employee cannot edit non-Open ticket

- **Test case ID:** `TC-TKT-016`
- **Module:** Ticket Management
- **Test scenario:** Employee cannot edit non-Open ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH own ticket after it leaves Open.
- **Execution steps:** 1. Run `TC-TKT-016` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; ticket unchanged.
- **Actual result:** Automated non-Open employee edit returns 403.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-017 — Administrator edits ticket in any status

- **Test case ID:** `TC-TKT-017`
- **Module:** Ticket Management
- **Test scenario:** Administrator edits ticket in any status
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH permitted field as admin on non-Open ticket.
- **Execution steps:** 1. Run `TC-TKT-017` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 updated ticket.
- **Actual result:** Automated admin core-field edit succeeds for a non-Open ticket.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-018 — Search

- **Test case ID:** `TC-TKT-018`
- **Module:** Ticket Management
- **Test scenario:** Search
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Search ticket ID/title/description using literal text and regex metacharacters.
- **Execution steps:** 1. Run `TC-TKT-018` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; only literal matches; user regex is escaped.
- **Actual result:** Automated tests cover literal regex search and search bounds.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-019 — Status filtering

- **Test case ID:** `TC-TKT-019`
- **Module:** Ticket Management
- **Test scenario:** Status filtering
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** GET list with `status=Open` and inspect each returned ticket.
- **Execution steps:** 1. Run `TC-TKT-019` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; returned tickets match Open.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-TKT-020 — Category filtering

- **Test case ID:** `TC-TKT-020`
- **Module:** Ticket Management
- **Test scenario:** Category filtering
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** GET admin list with valid category filter.
- **Execution steps:** 1. Run `TC-TKT-020` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; only selected category matches.
- **Actual result:** Automated filter test includes category=Network and asserts matching result.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-021 — Priority filtering

- **Test case ID:** `TC-TKT-021`
- **Module:** Ticket Management
- **Test scenario:** Priority filtering
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** GET admin list with valid priority filter.
- **Execution steps:** 1. Run `TC-TKT-021` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; only selected priority matches.
- **Actual result:** Automated filter test includes priority=High and asserts matching result.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-022 — Pagination

- **Test case ID:** `TC-TKT-022`
- **Module:** Ticket Management
- **Test scenario:** Pagination
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Request limit 1 on multiple disposable records.
- **Execution steps:** 1. Run `TC-TKT-022` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 with correct page, total and totalPages values.
- **Actual result:** Automated list test checks limit, page, total, and totalPages.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-023 — Employee comments on own ticket

- **Test case ID:** `TC-TKT-023`
- **Module:** Ticket Management
- **Test scenario:** Employee comments on own ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** POST valid comment to owned ticket.
- **Execution steps:** 1. Run `TC-TKT-023` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 201; comment author is authenticated employee.
- **Actual result:** Automated comment test asserts owner comment succeeds and server derives author.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-024 — Employee cannot comment on another ticket

- **Test case ID:** `TC-TKT-024`
- **Module:** Ticket Management
- **Test scenario:** Employee cannot comment on another ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** POST comment to second employee ticket.
- **Execution steps:** 1. Run `TC-TKT-024` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; no comment appended.
- **Actual result:** Automated comment test asserts cross-owner denial.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-025 — Administrator comments on ticket

- **Test case ID:** `TC-TKT-025`
- **Module:** Ticket Management
- **Test scenario:** Administrator comments on ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** POST valid comment as admin.
- **Execution steps:** 1. Run `TC-TKT-025` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 201; comment author is admin ID.
- **Actual result:** Automated admin comment succeeds in fake model app.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-026 — Administrator assigns ticket

- **Test case ID:** `TC-TKT-026`
- **Module:** Ticket Management
- **Test scenario:** Administrator assigns ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH assignment to existing disposable user.
- **Execution steps:** 1. Run `TC-TKT-026` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; assignedTo matches user ID.
- **Actual result:** Automated assignment test asserts admin assignment succeeds.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-027 — Administrator clears assignment

- **Test case ID:** `TC-TKT-027`
- **Module:** Ticket Management
- **Test scenario:** Administrator clears assignment
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** PATCH `assignedTo: null`.
- **Execution steps:** 1. Run `TC-TKT-027` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; assignedTo null.
- **Actual result:** Automated assignment test asserts clearing to null succeeds.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-028 — Nonexistent assignee

- **Test case ID:** `TC-TKT-028`
- **Module:** Ticket Management
- **Test scenario:** Nonexistent assignee
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Assign a valid 24-hex ID absent from disposable user set.
- **Execution steps:** 1. Run `TC-TKT-028` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 404 safe assignee-not-found response.
- **Actual result:** Automated assignment test asserts missing user returns 404.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-029 — Invalid ObjectId

- **Test case ID:** `TC-TKT-029`
- **Module:** Ticket Management
- **Test scenario:** Invalid ObjectId
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Use malformed ticket path ID.
- **Execution steps:** 1. Run `TC-TKT-029` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation response.
- **Actual result:** Automated ticket test asserts malformed ObjectId returns 400.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-030 — Nonexistent ticket

- **Test case ID:** `TC-TKT-030`
- **Module:** Ticket Management
- **Test scenario:** Nonexistent ticket
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Use valid-format ID absent from disposable store.
- **Execution steps:** 1. Run `TC-TKT-030` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 404 Ticket not found.
- **Actual result:** Automated ticket test asserts valid-format missing ID returns 404.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-031 — Administrator ticket deletion

- **Test case ID:** `TC-TKT-031`
- **Module:** Ticket Management
- **Test scenario:** Administrator ticket deletion
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Delete a ticket created/tracked in current disposable session.
- **Execution steps:** 1. Run `TC-TKT-031` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200 deletion message; ticket no longer retrievable.
- **Actual result:** Automated admin deletion succeeds against fake model.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-TKT-032 — Employee deletion denial

- **Test case ID:** `TC-TKT-032`
- **Module:** Ticket Management
- **Test scenario:** Employee deletion denial
- **Preconditions:** Existing automated cases use in-memory User/Ticket model doubles. Future API execution requires a disposable local database and disposable tickets.
- **Test data:** Employee attempts DELETE on a ticket.
- **Execution steps:** 1. Run `TC-TKT-032` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; ticket remains.
- **Actual result:** Automated employee deletion attempt returns 403.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

## Ticket Lifecycle

### TC-LIFE-001 — Open to In Progress

- **Test case ID:** `TC-LIFE-001`
- **Module:** Ticket Lifecycle
- **Test scenario:** Open to In Progress
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Admin PATCH status from Open to In Progress.
- **Execution steps:** 1. Run `TC-LIFE-001` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; In Progress; statusChanged true.
- **Actual result:** Approved-transition test asserts Open→In Progress returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-002 — In Progress to Resolved

- **Test case ID:** `TC-LIFE-002`
- **Module:** Ticket Lifecycle
- **Test scenario:** In Progress to Resolved
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Admin PATCH status from In Progress to Resolved.
- **Execution steps:** 1. Run `TC-LIFE-002` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; Resolved; statusChanged true.
- **Actual result:** Approved-transition test asserts In Progress→Resolved returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-003 — Resolved to Closed

- **Test case ID:** `TC-LIFE-003`
- **Module:** Ticket Lifecycle
- **Test scenario:** Resolved to Closed
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Admin PATCH status from Resolved to Closed.
- **Execution steps:** 1. Run `TC-LIFE-003` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; Closed; statusChanged true.
- **Actual result:** Approved-transition test asserts Resolved→Closed returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-004 — Resolved to In Progress

- **Test case ID:** `TC-LIFE-004`
- **Module:** Ticket Lifecycle
- **Test scenario:** Resolved to In Progress
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Admin PATCH status from Resolved back to In Progress.
- **Execution steps:** 1. Run `TC-LIFE-004` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; In Progress; statusChanged true.
- **Actual result:** Approved-transition test asserts Resolved→In Progress returns 200.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-005 — Repeated current status

- **Test case ID:** `TC-LIFE-005`
- **Module:** Ticket Lifecycle
- **Test scenario:** Repeated current status
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Request current status again, including Closed.
- **Execution steps:** 1. Run `TC-LIFE-005` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 200; statusChanged false; stored status unchanged.
- **Actual result:** Automated test asserts repeated Closed returns 200 and statusChanged=false.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-006 — Prohibited transitions

- **Test case ID:** `TC-LIFE-006`
- **Module:** Ticket Lifecycle
- **Test scenario:** Prohibited transitions
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Try disallowed edges in the approved state graph.
- **Execution steps:** 1. Run `TC-LIFE-006` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 409; original status unchanged.
- **Actual result:** Automated prohibited-transition test asserts 409 and unchanged stored statuses.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-007 — Closed is terminal

- **Test case ID:** `TC-LIFE-007`
- **Module:** Ticket Lifecycle
- **Test scenario:** Closed is terminal
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** From Closed request Open, In Progress, or Resolved.
- **Execution steps:** 1. Run `TC-LIFE-007` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 409 for different status; remains Closed.
- **Actual result:** Same test covers Closed→Open/In Progress/Resolved returning 409.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-008 — Employee status modification denied

- **Test case ID:** `TC-LIFE-008`
- **Module:** Ticket Lifecycle
- **Test scenario:** Employee status modification denied
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Employee PATCH status.
- **Execution steps:** 1. Run `TC-LIFE-008` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; status unchanged.
- **Actual result:** Automated employee status attempt returns 403 and leaves status unchanged.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-009 — Invalid status value

- **Test case ID:** `TC-LIFE-009`
- **Module:** Ticket Lifecycle
- **Test scenario:** Invalid status value
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Admin PATCH a value outside schema enum.
- **Execution steps:** 1. Run `TC-LIFE-009` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 validation response.
- **Actual result:** Automated invalid status enum case returns 400.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-LIFE-010 — Concurrent/stale status writes

- **Test case ID:** `TC-LIFE-010`
- **Module:** Ticket Lifecycle
- **Test scenario:** Concurrent/stale status writes
- **Preconditions:** Existing automated cases use fake ticket records. Future live test needs an isolated ticket and admin token; exact lifecycle must not be changed.
- **Test data:** Issue competing transitions from the same Resolved state.
- **Execution steps:** 1. Run `TC-LIFE-010` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Atomic predicate allows one update; stale request gets 409 (or same-target idempotent no-op).
- **Actual result:** Stale and simultaneous status writes are simulated with in-memory model; not real Mongo concurrency.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

## Frontend

### TC-FE-001 — Registration page

- **Test case ID:** `TC-FE-001`
- **Module:** Frontend
- **Test scenario:** Registration page
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Open /register.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Registration form and accessible validation fields render.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-002 — Login page

- **Test case ID:** `TC-FE-002`
- **Module:** Frontend
- **Test scenario:** Login page
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Open /login.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Login form renders and accepts valid credentials.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-003 — Employee dashboard

- **Test case ID:** `TC-FE-003`
- **Module:** Frontend
- **Test scenario:** Employee dashboard
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Sign in as employee and open /dashboard.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Employee summary and own-ticket data render.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-004 — Administrator dashboard

- **Test case ID:** `TC-FE-004`
- **Module:** Frontend
- **Test scenario:** Administrator dashboard
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Sign in as admin and open /admin.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Admin summary/global queue render.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-005 — Ticket creation form

- **Test case ID:** `TC-FE-005`
- **Module:** Frontend
- **Test scenario:** Ticket creation form
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Open /tickets/new.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Expected form fields render; server-owned status/owner are absent.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-006 — Ticket editing form

- **Test case ID:** `TC-FE-006`
- **Module:** Frontend
- **Test scenario:** Ticket editing form
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Edit an eligible owned Open ticket.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Allowed core fields render; status/assignment remain unavailable to employee.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-007 — Ticket details page

- **Test case ID:** `TC-FE-007`
- **Module:** Frontend
- **Test scenario:** Ticket details page
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Open an owned ticket or any ticket as admin.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Details, comments and role-appropriate controls render.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-008 — Client form validation

- **Test case ID:** `TC-FE-008`
- **Module:** Frontend
- **Test scenario:** Client form validation
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Exercise valid/invalid title, description, category and priority in helper/UI.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Boundary-valid input passes; invalid and whitespace-only values show field errors.
- **Actual result:** Frontend helper suite covers validation values/bounds; not component rendering.
- **Status:** Passed
- **Priority:** Medium
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-FE-009 — Duplicate submission protection

- **Test case ID:** `TC-FE-009`
- **Module:** Frontend
- **Test scenario:** Duplicate submission protection
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Submit twice while first save remains pending.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** At most one submission executes; lock releases after rejection.
- **Actual result:** Two frontend helper tests cover concurrent submission suppression and lock release.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-FE-010 — Loading states

- **Test case ID:** `TC-FE-010`
- **Module:** Frontend
- **Test scenario:** Loading states
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Inspect list/detail while request is pending.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Visible loading state resolves after response.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-011 — Empty states

- **Test case ID:** `TC-FE-011`
- **Module:** Frontend
- **Test scenario:** Empty states
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Use no-ticket account or unmatched filter.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Clear empty state shown, distinct from error.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-012 — API error handling

- **Test case ID:** `TC-FE-012`
- **Module:** Frontend
- **Test scenario:** API error handling
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Trigger safe API 4xx in disposable environment.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Safe API message displayed; no internal detail.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-013 — Network failure

- **Test case ID:** `TC-FE-013`
- **Module:** Frontend
- **Test scenario:** Network failure
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Stop isolated API and trigger request.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Network error is surfaced without breaking navigation.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-014 — HTTP 429 feedback

- **Test case ID:** `TC-FE-014`
- **Module:** Frontend
- **Test scenario:** HTTP 429 feedback
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Trigger rate limit in disposable environment.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Rate limit message is visible and actionable.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-015 — Expired authentication UI

- **Test case ID:** `TC-FE-015`
- **Module:** Frontend
- **Test scenario:** Expired authentication UI
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Allow test JWT to expire and make protected request.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** 401 clears in-memory session and returns to login.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-016 — Stale edit permissions UI

- **Test case ID:** `TC-FE-016`
- **Module:** Frontend
- **Test scenario:** Stale edit permissions UI
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Leave edit page open while admin changes status, then submit.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Backend rejects stale write; UI displays error without unauthorized edit.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-017 — Mobile responsiveness

- **Test case ID:** `TC-FE-017`
- **Module:** Frontend
- **Test scenario:** Mobile responsiveness
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Inspect around 390×844 CSS px.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** No unusable overflow; forms/navigation/tickets remain usable.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-018 — Tablet responsiveness

- **Test case ID:** `TC-FE-018`
- **Module:** Frontend
- **Test scenario:** Tablet responsiveness
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Inspect around 768×1024 CSS px.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Layout and controls remain readable/operable.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-019 — Desktop responsiveness

- **Test case ID:** `TC-FE-019`
- **Module:** Frontend
- **Test scenario:** Desktop responsiveness
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Inspect around 1440×900 CSS px.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Readable sidebar/content, no overlap.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Low
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-020 — Keyboard navigation

- **Test case ID:** `TC-FE-020`
- **Module:** Frontend
- **Test scenario:** Keyboard navigation
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Use keyboard only through auth and ticket flows.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Logical tab order, visible focus, controls operable.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-FE-021 — Accessible form labels

- **Test case ID:** `TC-FE-021`
- **Module:** Frontend
- **Test scenario:** Accessible form labels
- **Preconditions:** Use the React UI at http://localhost:5173 with a disposable account. Helper tests do not render React; no Phase 6.1 browser run occurred.
- **Test data:** Inspect labels/errors/accessibility tree.
- **Execution steps:** 1. Open the route/control in the scenario. 2. Perform the interaction using disposable data. 3. Verify the expected rendered state and record browser/viewport.
- **Expected result:** Inputs have associated labels and errors are associated/announced.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

## Security

### TC-SEC-001 — Authentication bypass

- **Test case ID:** `TC-SEC-001`
- **Module:** Security
- **Test scenario:** Authentication bypass
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Call protected auth/ticket route with no token.
- **Execution steps:** 1. Run `TC-SEC-001` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401; protected data is not returned.
- **Actual result:** Automated auth/ticket missing-token cases return 401.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-002 — Invalid/expired JWT

- **Test case ID:** `TC-SEC-002`
- **Module:** Security
- **Test scenario:** Invalid/expired JWT
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Try malformed, unsigned, tampered, wrong algorithm/key/claims, expired tokens.
- **Execution steps:** 1. Run `TC-SEC-002` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 401 generic response; no verifier internals.
- **Actual result:** Automated token tests cover malformed, unsigned, algorithm, key, claims, tampering and expiry.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-003 — Broken access control

- **Test case ID:** `TC-SEC-003`
- **Module:** Security
- **Test scenario:** Broken access control
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Employee calls admin-only operation; admin calls authorized operation.
- **Execution steps:** 1. Run `TC-SEC-003` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403 for employee; allowed admin operation succeeds.
- **Actual result:** Automated role and ticket admin-operation tests use in-memory users/models.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-004 — IDOR

- **Test case ID:** `TC-SEC-004`
- **Module:** Security
- **Test scenario:** IDOR
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Employee reads/edits/comments on another owner ticket.
- **Execution steps:** 1. Run `TC-SEC-004` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 403; other-user record remains unchanged.
- **Actual result:** Automated ticket tests cover cross-owner read, edit, comment and employee list scoping.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-005 — Privilege escalation

- **Test case ID:** `TC-SEC-005`
- **Module:** Security
- **Test scenario:** Privilege escalation
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Send role=admin in public signup.
- **Execution steps:** 1. Run `TC-SEC-005` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 400 and no privileged user.
- **Actual result:** Automated public role assignment attempt is rejected with 400.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-006 — Mass assignment

- **Test case ID:** `TC-SEC-006`
- **Module:** Security
- **Test scenario:** Mass assignment
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Attempt protected/internal fields in request bodies.
- **Execution steps:** 1. Run `TC-SEC-006` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Strict schemas reject fields; protected values unchanged.
- **Actual result:** Automated strict-schema/mass-assignment tests reject forbidden fields.
- **Status:** Passed
- **Priority:** Critical
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-007 — NoSQL injection

- **Test case ID:** `TC-SEC-007`
- **Module:** Security
- **Test scenario:** NoSQL injection
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Try `$where` and regex syntax in list input.
- **Execution steps:** 1. Run `TC-SEC-007` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Operator input rejected; regex syntax treated literally.
- **Actual result:** Automated query tests reject `$where` and treat regex syntax literally.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-008 — Stored XSS

- **Test case ID:** `TC-SEC-008`
- **Module:** Security
- **Test scenario:** Stored XSS
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Submit inert script-like title/comment in disposable data and inspect rendering.
- **Execution steps:** 1. Run `TC-SEC-008` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Content remains text; no script execution.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-SEC-009 — Reflected XSS

- **Test case ID:** `TC-SEC-009`
- **Module:** Security
- **Test scenario:** Reflected XSS
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Submit inert encoded marker via search and inspect UI.
- **Execution steps:** 1. Run `TC-SEC-009` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Marker is text; no execution or unsafe HTML insertion.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-SEC-010 — CORS configuration

- **Test case ID:** `TC-SEC-010`
- **Module:** Security
- **Test scenario:** CORS configuration
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Check configured localhost origin and a disallowed origin in controlled setup.
- **Execution steps:** 1. Run `TC-SEC-010` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Configured origin works; unrelated origin is not granted access.
- **Actual result:** The developer previously reported that the configured localhost origin worked after correcting an origin mismatch. The disallowed-origin behavior was not verified, and this case was not rerun in Phase 6.1.
- **Status:** Not Executed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-011 — Rate limiting

- **Test case ID:** `TC-SEC-011`
- **Module:** Security
- **Test scenario:** Rate limiting
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Repeat login attempts at the documented rate.
- **Execution steps:** 1. Run `TC-SEC-011` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** After five failures in window, request is 429.
- **Actual result:** Automated limiter test passed in isolated app; not live Postman.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-012 — Sensitive response fields

- **Test case ID:** `TC-SEC-012`
- **Module:** Security
- **Test scenario:** Sensitive response fields
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Inspect auth, ticket and comment response bodies.
- **Execution steps:** 1. Run `TC-SEC-012` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** No password/hash or unallowlisted internal fields.
- **Actual result:** Automated public-response allowlist tests cover auth/ticket/comment data.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-013 — Generic production error response

- **Test case ID:** `TC-SEC-013`
- **Module:** Security
- **Test scenario:** Generic production error response
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Induce unexpected error in isolated model test.
- **Execution steps:** 1. Run `TC-SEC-013` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** 500 message is generic; internal diagnostic not returned.
- **Actual result:** Automated unexpected-error test asserts generic response.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-014 — Secret-file protection

- **Test case ID:** `TC-SEC-014`
- **Module:** Security
- **Test scenario:** Secret-file protection
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Check Git ignore/index metadata only for .env paths.
- **Execution steps:** 1. Run `TC-SEC-014` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Both .env files ignored and untracked; contents never read.
- **Actual result:** Git metadata check confirms server/.env and client/.env ignored/untracked; contents not read.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-015 — Dependency vulnerabilities

- **Test case ID:** `TC-SEC-015`
- **Module:** Security
- **Test scenario:** Dependency vulnerabilities
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Run approved offline/local audit only if supported.
- **Execution steps:** 1. Run `TC-SEC-015` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Report actual scope/date; no clean result without evidence.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.

### TC-SEC-016 — JWT algorithm and claim checks

- **Test case ID:** `TC-SEC-016`
- **Module:** Security
- **Test scenario:** JWT algorithm and claim checks
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Test algorithm, signature, issuer, audience and expiry.
- **Execution steps:** 1. Run `TC-SEC-016` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Invalid tokens all return 401.
- **Actual result:** Automated JWT test covers algorithm and claim failures.
- **Status:** Passed
- **Priority:** High
- **Screenshot evidence filename:** No screenshot captured; automated/prior evidence is text. See planned baseline screenshot checklist.

### TC-SEC-017 — Proxy trust/CORS source review

- **Test case ID:** `TC-SEC-017`
- **Module:** Security
- **Test scenario:** Proxy trust/CORS source review
- **Preconditions:** Use only an authorized disposable local test application/data. No production or third-party target; no live security probe was run in Phase 6.1.
- **Test data:** Inspect trust proxy and configured CORS; do not test deployment.
- **Execution steps:** 1. Run `TC-SEC-017` using its documented Postman request or isolated automated case. 2. Inspect HTTP status and JSON body. 3. Verify no unexpected data mutation and record the actual result.
- **Expected result:** Proxy trust remains disabled by default; deployment-specific attribution is not claimed.
- **Actual result:** Not executed in Phase 6.1 preparation; no live API request or browser test was run.
- **Status:** Not Executed
- **Priority:** Medium
- **Screenshot evidence filename:** Not captured; assign a redacted evidence filename after execution. Do not treat a planned filename as evidence.


### TC-SEC-018 — Oversized JSON body is rejected safely

- **Test case ID:** `TC-SEC-018`
- **Module:** Security
- **Test scenario:** Oversized valid JSON body is rejected before route logic
- **Preconditions:** Run the isolated backend automated test using `createApp` and fake User-model doubles; no live database is needed.
- **Test data:** A valid registration-shaped JSON body with a 110 KB name, exceeding the configured 100 KB Express JSON body limit.
- **Execution steps:** 1. Send the request to `POST /api/auth/register` through the composed Express app. 2. Inspect status and response shape. 3. Check that the submitted sentinel is absent from the response and fake User-model call count is zero.
- **Expected result:** HTTP 413 with `{ "error": { "message": "Request body is too large." } }`; no request body, parser internals, or stack trace is returned; registration/database logic is not reached.
- **Actual result:** The targeted automated test passed. It observed HTTP 413, the exact safe response shape, no sentinel echo, and zero User-model calls.
- **Status:** Passed (automated model-double/loopback HTTP test; not live MongoDB integration)
- **Priority:** Medium
- **Screenshot evidence filename:** None; automated test output is not a screenshot.
