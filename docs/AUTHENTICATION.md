# Authentication API

The Phase 3 authentication API is mounted under `/api/auth`. Public registration always creates an `employee`. A request containing a `role` field is rejected; privileged roles must be assigned through an authorized administrative process, not public signup.

The Express JSON parser is capped at 100 KB before authentication routes run. A JSON body above that limit returns HTTP `413 Payload Too Large` with `{ "error": { "message": "Request body is too large." } }`; the response does not echo the request or disclose parser internals.

Passwords must contain at least 12 characters and no more than 72 UTF-8 bytes, matching bcrypt's supported input length. Passwords are hashed with bcryptjs using 12 salt rounds. The plaintext password and password hash are never included in an API response.

JWTs are signed with HS256 using `JWT_SECRET` from `server/.env`. `JWT_EXPIRES_IN` controls their lifetime and defaults to `1h`; accepted forms are positive durations such as `15m`, `1h`, or `7d`. Protected routes verify the signature, algorithm, issuer, audience, and expiration, then load the current user from MongoDB so current role changes take effect immediately. Tokens cannot currently be revoked before expiry; revocation/versioning remains a future session-design decision.

## Register

`POST /api/auth/register`

Request:

```json
{
  "name": "Example User",
  "email": "example.user@example.test",
  "password": "replace-with-a-disposable-test-password"
}
```

Success (`201 Created`):

```json
{
  "user": {
    "id": "<user-id>",
    "name": "Example User",
    "email": "example.user@example.test",
    "role": "employee",
    "createdAt": "<iso-timestamp>"
  },
  "token": "<signed-jwt>",
  "tokenType": "Bearer",
  "expiresIn": "1h"
}
```

Malformed or invalid data returns `400 Bad Request`. Unknown fields, including `role`, are rejected. An existing email or a MongoDB duplicate-key race returns `409 Conflict` with the same safe message:

```json
{
  "error": {
    "message": "An account with this email already exists."
  }
}
```

## Log in

`POST /api/auth/login`

Request:

```json
{
  "email": "example.user@example.test",
  "password": "replace-with-the-registration-password"
}
```

Success returns the same `user`, `token`, `tokenType`, and `expiresIn` shape as registration (`200 OK`). Unknown email and incorrect password both return `401 Unauthorized` with `Invalid email or password.`. The controller always performs a bcrypt comparison for either case, using a valid dummy hash for unknown users and temporarily blocked identifiers. The dummy hash uses the configured bcrypt cost. This reduces a direct comparison-path timing distinction; it does not make response times perfectly constant.

After five failed login attempts for the same normalized email within the configured failure window, further attempts for that email are temporarily throttled for 15 minutes. A successful login clears that email's failure state. Throttled attempts keep the generic `401` response so the API does not distinguish a blocked email or reveal whether it belongs to an account. Login also retains its IP rate limit below.

## Read the current user

`GET /api/auth/me`

Send the JWT in the standard authorization header:

```http
Authorization: Bearer <signed-jwt>
```

Success (`200 OK`) returns only the current user's public fields:

```json
{
  "user": {
    "id": "<user-id>",
    "name": "Example User",
    "email": "example.user@example.test",
    "role": "employee",
    "createdAt": "<iso-timestamp>"
  }
}
```

Missing, malformed, invalid, expired, or no-longer-valid tokens return `401 Unauthorized`. Role restrictions use `requireRole(...)`; ownership checks use `requireOwnerOrAdmin(...)` or `assertOwnerOrAdmin(...)` in the Phase 4 ticket routes. See `docs/TICKET_API.md` for ticket permissions and endpoint behavior. Phase 3 itself did not add ticket management endpoints.

## Rate limits and verification scope

Login is limited to five attempts per IP per 15 minutes, and registration to ten per IP per 15 minutes. The IP limiter and per-email failed-login store are process-local memory state: both reset on restart and do not coordinate across multiple instances. The failed-login map is bounded to 10,000 identifiers and expires entries; multi-instance production needs shared stores for consistent enforcement.

Express explicitly uses `trust proxy = false` by default. Behind a reverse proxy, rate limiting sees the immediate peer until an operator configures trust for the exact deployment topology. Set a specific, validated proxy hop count or trusted proxy range only after confirming that the application cannot be reached around the proxy and that every request path has the expected chain length. Do not blindly set trust to `true` or rely on client-controlled forwarded headers. Re-test rate-limit IP attribution in the deployed topology. The current configuration does not add custom `express-rate-limit` proxy options.

The duplicate-email `409 Conflict` is an intentional signup usability tradeoff and reveals that the email is already registered. Login failures remain generic. Removing this registration signal would require a different signup flow, such as generic messaging with email follow-up.

Account deactivation is not currently represented in the User schema. Adding it requires a product requirement and a schema/authentication change. The API returns a Bearer token in JSON. The current React client keeps the token and public user object in React memory only: reload clears the session and requires a new login, while an active session remains available to successful script injection. No token is stored in localStorage, sessionStorage, or a cookie. An HttpOnly-cookie design would change transport behavior and require a CSRF strategy.

## Development-only administrator provisioning

There is no dedicated administrator seed script. For local development or an assessment environment, provision a separate administrator account through an authorized database administrator:

1. Register a separate account through the normal public registration form or `POST /api/auth/register` flow.
2. Confirm the public flow assigned the `employee` role. Public registration rejects a supplied `role` field.
3. An authorized database administrator opens the `resolveit` database in MongoDB Atlas Data Explorer, locates the account in the users collection using its normalized email, and updates only its `role` field from `employee` to `admin`. Do not change the password hash or other account fields.
4. Sign out and sign in again. The client keeps session data in memory, and the API reloads the current role from MongoDB when authenticating requests.
5. Verify that the signed-in account can open the administrator dashboard and that the displayed account role is `admin`.

This is a development-only operational procedure, not an app feature or a seed script. Public registration must never grant or accept `admin`: allowing an unauthenticated caller to choose a privileged role would create an immediate privilege-escalation path. The database edit is restricted to an authorized operator and a separate account. It is unrelated to the MongoDB application database user's permissions: that Atlas database user should receive database-specific `readWrite` on `resolveit` (`readWrite@resolveit`), not a broad cluster-wide role. That database credential is never the same thing as an application user's `admin` role.

The isolated suite uses a fake in-memory User model and temporary local HTTP listeners. Its E11000 case simulates the MongoDB error and does not verify real unique-index enforcement, driver behavior, or CRUD operations. Real MongoDB integration belongs in a separate opt-in suite using an explicitly authorized disposable database.

Run the isolated suite with `npm test`. It uses a fake in-memory User model and temporary local HTTP listeners; it does not connect to or modify the development Atlas database. The duplicate-key race test simulates MongoDB error code `11000`. It does not prove live Atlas index enforcement or CRUD behavior.

## Phase 3 verification record

The user independently verified the completed Phase 3 work in the VS Code terminal and reported: `npm test` — 15 tests, 15 passed, 0 failed, 0 skipped, duration `556.894417 ms`; JavaScript syntax checks — passed; `git check-ignore -v server/.env` — confirmed ignored by `.gitignore` line 2; and `git diff --check` — passed. These are user-reported results and are recorded separately from earlier runs.

![Earlier Phase 3 security test output; not the user's latest 556.894417 ms run](screenshots/phase-3-security-test-results.png)

The screenshot shows an earlier 15-test run with a different duration; no screenshot of the user's latest terminal output was supplied. These results do not include a real MongoDB integration test. The E11000 case remains simulated, and live duplicate-index enforcement, CRUD behavior, and Atlas connectivity were not tested as part of Phase 3 automated verification.

## Current regression-suite note

The latest verified repository suite has 40 backend tests and 14 frontend helper tests (54 total), with zero failures or skips. The backend suite includes correctly signed expired-token rejection and the parser-level oversized JSON 413 regression; the latter applies before authentication route logic. These tests use local listeners and in-memory model doubles rather than a live MongoDB connection. The Phase 3 verification record above remains an accurate historical result from that phase.
