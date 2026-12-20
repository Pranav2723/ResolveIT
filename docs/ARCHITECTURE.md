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
    healthRoutes.js      Database-aware API health endpoint
  validation/
    authValidation.js    Strict registration and login input schemas
```

`server/test/auth.test.js` contains isolated authentication and authorization tests.

## Data model

- `User` stores a normalized unique email, display name, role, password hash, and timestamps. `passwordHash` is excluded from ordinary query results and removed by the JSON transform. Phase 3 hashes passwords with bcryptjs and allowlists public response fields.
- `Ticket` stores an immutable public `ticketId`, title, description, category, priority, status, creator, optional assignee, embedded comments, and timestamps. Comments refer to their author and have their own creation timestamp. The three declared indexes support unique ticket lookup and common employee/admin list ordering; their purpose is documented beside each declaration.
- The CodeZero Activity 1 review is complete. It resulted in documentation comments only; the fields, validations, defaults, enums, timestamps, and index declarations were preserved. See `docs/CODE0_USAGE.md` for findings and decisions.

## Configuration and safety

Copy `server/.env.example` to `server/.env` and set the Atlas URI, a private JWT secret, and optional JWT expiration. The environment loader reads this file independently of the shell's current directory and validates required values without printing them. `.env` files are ignored by Git. The server does not print raw database errors, and the API error handler returns generic messages for internal failures. JWTs use HS256, a configured expiration, issuer, and audience. The health endpoint reports a `503` response while the Mongoose connection is not ready. The backend defaults to port `5001` to avoid the host's macOS Control Center/AirTunes responder on port `5000`. The user manually verified `GET /api/health` on port `5001` returned HTTP `200` with `status: ok` and `database: connected` after an Atlas IP Access List update.

`createApp` explicitly disables Express proxy trust by default. Deployments behind a reverse proxy must configure only the exact trusted proxy chain after confirming network reachability and consistent hop counts; forwarded IP headers must not be trusted blindly. Login and registration IP rate limits depend on correct `req.ip` attribution. The per-email failed-login map and the default IP limiter store are process-local, bounded/expiring where applicable, and not shared across multiple instances.

Password hashing uses bcrypt cost 12 outside isolated test configuration. Controller construction validates the cost; only `NODE_ENV=test` allows a lower value (bounded from 4 to 16) for test runtime. Login always compares either the account hash or a valid dummy hash at the configured cost, but this does not promise identical end-to-end timing.

## Request flow

Express applies Helmet, CORS, and a bounded JSON body parser before API routes. `POST /api/auth/register` and `POST /api/auth/login` use strict Zod body validation and separate IP rate limits. Registration fixes the role to `employee`; a supplied `role` field is rejected. `GET /api/auth/me` requires a valid Bearer token and reloads the user from MongoDB. Reusable middleware enforces roles and owner/admin access for later ticket routes. Login also uses normalized per-email failed-attempt state: five failures trigger a temporary 15-minute throttle, successful authentication resets it, and throttled responses remain generic. Unknown routes become a 404 `AppError`; the final error middleware maps application, validation, Mongoose cast, duplicate-key, malformed-JSON, and rate-limit errors to safe HTTP responses. Endpoint examples and operational limits are in `docs/AUTHENTICATION.md`.

Authentication tests use a fake in-memory User model and temporary local HTTP listeners, so `npm test` does not connect to or modify Atlas. JWT tests exercise algorithm, signature, issuer, audience, and expiry rejection. The E11000 race case is simulated; it does not test live database index enforcement. Real MongoDB integration remains a separate, explicitly authorized disposable-database task. See `docs/CODE0_USAGE.md` for the user-performed CodeZero Activity 2 review, all 16 findings, follow-up decisions, and screenshots.
