# ResolveIT Architecture

## Current backend foundation

The repository uses ES modules. `createApp` keeps Express composition independent from the process entry point and environment loading so routes and middleware can be exercised with isolated dependencies. The entry point connects to MongoDB before opening the HTTP listener and closes both resources on `SIGINT` or `SIGTERM`.

```text
server/src/
  app.js                 Express middleware and route composition
  server.js              Database startup and graceful shutdown
  config/
    env.js               Environment loading and startup validation
    database.js          Mongoose connect/disconnect helpers
  controllers/
    authController.js    Registration, login, and public user responses
    ticketController.js  Ticket operations, ownership checks, and safe responses
  middleware/
    authenticate.js      JWT bearer verification and current-user lookup
    authorize.js         Role and owner/admin authorization helpers
    authRateLimit.js     Login and registration rate limits
    errorHandler.js      HTTP errors, 404 fallback, sanitized error responses
    validateRequest.js   Request body validation
  security/
    loginAttemptStore.js Bounded temporary per-email failed-login state
  models/
    User.js              Employee/admin account model
    Ticket.js            Ticket and embedded comment models
  routes/
    authRoutes.js        Registration, login, and current-user endpoints
    ticketRoutes.js      Authenticated ticket API routes
    healthRoutes.js      Database-aware API health endpoint
  validation/
    authValidation.js    Strict registration and login input schemas
    ticketValidation.js  Ticket body, query, path, and status validation
```

`server/test/auth.test.js` contains isolated authentication and authorization tests.
`server/test/ticket.test.js` contains isolated ticket API tests using an in-memory model double.

## Data model

- `User` stores a normalized unique email, display name, role, password hash, and timestamps. `passwordHash` is excluded from ordinary query results and removed by the JSON transform. Phase 3 hashes passwords with bcryptjs and allowlists public response fields.
- `Ticket` stores an immutable public `ticketId`, title, description, category, priority, status, creator, optional assignee, embedded comments, and timestamps. Comments refer to their author and have their own creation timestamp. The three declared indexes support unique ticket lookup and common employee/admin list ordering; their purpose is documented beside each declaration.
- The CodeZero Activity 1 review is complete. It resulted in documentation comments only; the fields, validations, defaults, enums, timestamps, and index declarations were preserved. See `docs/CODE0_USAGE.md` for findings and decisions.

## Configuration and safety

Copy `server/.env.example` to `server/.env` and set the Atlas URI, a private JWT secret, and optional JWT expiration. The environment loader reads this file independently of the shell's current directory and validates required values without printing them. `.env` files are ignored by Git. The server does not print raw database errors, and the API error handler returns generic messages for internal failures. JWTs use HS256, a configured expiration, issuer, and audience. The health endpoint reports a `503` response while the Mongoose connection is not ready. The backend defaults to port `5001` to avoid the host's macOS Control Center/AirTunes responder on port `5000`. The user manually verified `GET /api/health` on port `5001` returned HTTP `200` with `status: ok` and `database: connected` after an Atlas IP Access List update.

`createApp` explicitly disables Express proxy trust by default. Deployments behind a reverse proxy must configure only the exact trusted proxy chain after confirming network reachability and consistent hop counts; forwarded IP headers must not be trusted blindly. Login and registration IP rate limits depend on correct `req.ip` attribution. The per-email failed-login map and the default IP limiter store are process-local, bounded/expiring where applicable, and not shared across multiple instances.

The Atlas application database user should have only database-specific `readWrite` permission on the `resolveit` database (`readWrite@resolveit`). This MongoDB credential grants database operations; it is separate from the ResolveIT application `admin` role. Public registration always creates employees. A development-only administrator is provisioned by registering a separate employee account and having an authorized Atlas database administrator update only that account's role field to `admin`; sign out and sign in again, then verify the admin dashboard. No seed script exists. The steps and privilege-escalation rationale are in `docs/AUTHENTICATION.md`.

Password hashing uses bcrypt cost 12 outside isolated test configuration. Controller construction validates the cost; only `NODE_ENV=test` allows a lower value (bounded from 4 to 16) for test runtime. Login always compares either the account hash or a valid dummy hash at the configured cost, but this does not promise identical end-to-end timing.

## Request flow

Express applies Helmet, CORS, and a JSON body parser capped at 100 KB before API routes. A larger JSON body is rejected by the parser with HTTP 413 and the generic `{ error: { message: "Request body is too large." } }` format before route business logic. `POST /api/auth/register` and `POST /api/auth/login` use strict Zod body validation and separate IP rate limits. Registration fixes the role to `employee`; a supplied `role` field is rejected. `GET /api/auth/me` requires a valid Bearer token and reloads the user from MongoDB. All `/api/tickets` routes require the same Bearer authentication middleware. Employees are scoped to their own tickets, and reusable role and ownership helpers are applied on the server. Ticket request bodies, query parameters, and path IDs use strict Zod validation. Ticket creation and updates use explicit field allowlists; search text is regex-escaped before it reaches MongoDB.

The ticket lifecycle is `Open → In Progress → Resolved → Closed`, with `Resolved → In Progress` allowed and `Closed` terminal. Only admins can update status. A status write matches both the ticket `_id` and the current status that was checked before the transition, so concurrent/stale writers cannot apply a transition based on an obsolete state. A stale update returns `409`; requesting the current status is an idempotent no-op. Employee core-field writes similarly match `_id`, `createdBy`, and `status: 'Open'` in the database operation. These conditional-write protections were checked with in-memory race simulations; database-level concurrency has not been verified. This lifecycle was approved by the user and uses the existing schema enum without schema changes. Ticket list pagination is bounded to page `1000` and limit `100`, for a maximum offset of `99,900`; search text is limited to 100 characters and regex-escaped. Endpoint details and validation limits are in `docs/TICKET_API.md`.

Login also uses normalized per-email failed-attempt state: five failures trigger a temporary 15-minute throttle, successful authentication resets it, and throttled responses remain generic. Unknown routes become a 404 `AppError`; the final error middleware maps application, validation, Mongoose cast, duplicate-key, malformed-JSON, oversized-JSON (`413`), and rate-limit errors to safe HTTP responses. Endpoint examples and operational limits for auth are in `docs/AUTHENTICATION.md`.

Authentication and ticket HTTP tests use in-memory model doubles and temporary local listeners, so `npm test` does not connect to or modify Atlas. JWT tests exercise algorithm, signature, issuer, audience, and expiry rejection. Ticket tests simulate creation, queries, updates, status races, and an employee edit interleaved with an administrator status change; the E11000 auth case is simulated too. The suite does not verify real CRUD, live index enforcement, Mongoose/MongoDB driver behavior, or database concurrency. Real MongoDB integration remains a separate, explicitly authorized disposable-database task. See `docs/CODE0_USAGE.md` for the user-performed CodeZero Activities 1–3 and the Activity 3 findings and subsequent independent validation.

### Request and security flow

```mermaid
flowchart LR
  Browser["React client<br/>localhost:5173"] -->|"JSON + Bearer JWT"| Express["Express API<br/>localhost:5001/api"]
  Express --> Middleware["Helmet, CORS, 100 KB JSON parser<br/>validation, authentication, authorization"]
  Middleware --> Controllers["Route controllers<br/>allowlisted operations"]
  Controllers --> Mongoose["Mongoose models"]
  Mongoose --> MongoDB[(MongoDB)]
  Middleware --> Errors["Centralized safe errors<br/>including HTTP 413"]
  Errors --> Browser
  MongoDB --> Controllers
  Controllers --> Browser
```

For protected requests, the client sends its in-memory Bearer token. Authentication verifies the configured JWT algorithm, signature, issuer, audience, and expiration, then reloads the current user. Role and ticket-ownership middleware decides whether the controller can run. Controllers validate and allowlist fields before using Mongoose. The JSON parser limit is applied before routing; oversized request bodies return 413 without reaching controller/database operations.

## React frontend

The React client is an independent Vite application in `client/`. React Router provides the public and protected route tree. Tailwind CSS 4 is compiled by the Vite plugin; reusable field, button, status, feedback, table, and layout styles live in shared components and `src/styles.css`.

```text
client/
  index.html
  vite.config.js
  .env.example
  src/
    main.jsx                 BrowserRouter and AuthProvider entry
    App.jsx                  Public, protected, role-gated route tree
    api/
      http.js                Fetch JSON client and Bearer/error handling
      tickets.js             Ticket enums, query encoding, lifecycle options
    auth/
      AuthContext.jsx        In-memory user/token session and API client
      accessPolicy.js        Role and session route decision helper
      ProtectedRoute.jsx     Login redirect and role route guard
    components/
      Feedback.jsx           Loading, error, empty, and page header UI
      StatusBadge.jsx        Ticket status and priority indicators
      TicketForm.jsx         Shared create/edit ticket form and validation
      TicketTable.jsx        Responsive ticket summary rows
    layout/
      AppLayout.jsx          Responsive sidebar/header shell
      navigation.js          Role-specific navigation items
    pages/
      AccountPage.jsx        Read-only authenticated profile details
      AuthPages.jsx          Login and employee registration
      DashboardPage.jsx      Employee/admin ticket summaries
      TicketDetailsPage.jsx  Ticket details, edits, comments, admin controls
      TicketFormPage.jsx     Ticket creation
      TicketListPage.jsx     Search, filters, and pagination
      NotFoundPage.jsx       Unknown-route state
    utils/validation.js      Client checks aligned to request schemas
    utils/submissionLock.js  In-flight ticket-form submission guard
    __tests__/              Node built-in validation/role/navigation tests
```

`GET /api/auth/me` remains available but the current client does not call it on startup: sessions intentionally live only in React memory. Login and registration use the existing API response, and protected API calls send its signed token in `Authorization: Bearer <token>`. A `401` clears the in-memory session. Reloading the page loses the session and requires another login; an active page remains exposed to any successful script injection. No bearer token is stored in localStorage, sessionStorage, or a cookie. Changing to an HttpOnly cookie would require a separate transport and CSRF design decision.

The client uses the existing endpoints without modifying backend contracts: `/api/auth/register`, `/api/auth/login`, `/api/tickets`, `/api/tickets/:id`, `/api/tickets/:id/comments`, `/api/tickets/:id/status`, and `/api/tickets/:id/assignment`. Frontend role gates only shape navigation and route presentation; the Express authentication, ownership, and role middleware remains the access-control boundary. Ticket creation omits status and owner fields, employee edits omit status/assignment, and only the admin details view calls status, assignment, and delete endpoints.

`VITE_API_BASE_URL` defaults to `http://localhost:5001/api`; `client/.env.example` documents this non-secret local setting. Vite listens on the local interface at port `5173`; open `http://localhost:5173` so the browser origin matches the backend's configured local CORS origin. The profile view is read-only because there is no profile-update API; admin assignees are entered by existing user ID because there is no user-list API. These are current API-surface limitations, not new backend changes. JWT authentication is memory-only in the client, so a page reload requires login again.

The current verified automated suite has 40 backend tests and 14 frontend tests (54 total), with zero failures or skips. Backend tests use fake in-memory User/Ticket models and temporary loopback listeners; they are simulated API behavior, not live MongoDB integration. Frontend tests exercise helper functions and do not render React components or mock browser HTTP behavior. The production build and JavaScript syntax checks passed. CodeZero Activities 1–5 and the independent review/correction history are recorded in `docs/CODE0_USAGE.md` and `docs/DEVELOPMENT_LOG.md`. The Phase 6 Postman report remains a separate, partially evidenced manual run; it is not included in the 54 automated tests.
