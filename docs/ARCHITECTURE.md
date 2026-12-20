# ResolveIT Architecture

## Current backend foundation

The repository uses ES modules. The Express application is kept separate from the process entry point so routes and middleware can be imported independently for later tests. The entry point connects to MongoDB before opening the HTTP listener and closes both resources on `SIGINT` or `SIGTERM`.

```text
server/src/
  app.js                 Express middleware and route composition
  server.js              Database startup and graceful shutdown
  config/
    env.js               Environment loading and startup validation
    database.js          Mongoose connect/disconnect helpers
  middleware/
    errorHandler.js      HTTP errors, 404 fallback, sanitized error responses
  models/
    User.js              Employee/admin account model
    Ticket.js            Ticket and embedded comment models
  routes/
    healthRoutes.js      Database-aware API health endpoint
```

## Data model

- `User` stores a normalized unique email, display name, role, password hash, and timestamps. `passwordHash` is excluded from ordinary query results and removed by the JSON transform. Hashing and role-safe public registration are implemented in Phase 3.
- `Ticket` stores an immutable public `ticketId`, title, description, category, priority, status, creator, optional assignee, embedded comments, and timestamps. Comments refer to their author and have their own creation timestamp. The three declared indexes support unique ticket lookup and common employee/admin list ordering; their purpose is documented beside each declaration.
- The CodeZero Activity 1 review is complete. It resulted in documentation comments only; the fields, validations, defaults, enums, timestamps, and index declarations were preserved. See `docs/CODE0_USAGE.md` for findings and decisions.

## Configuration and safety

Copy `server/.env.example` to `server/.env` and set the Atlas URI and a private JWT secret. The environment loader reads this file independently of the shell's current directory and validates required values without printing them. `.env` files are ignored by Git. The server does not print raw database errors, and the API error handler returns generic messages for internal failures. The health endpoint reports a `503` response while the Mongoose connection is not ready. The backend defaults to port `5001` to avoid the host's macOS Control Center/AirTunes responder on port `5000`. After an Atlas IP Access List update, the user manually verified `GET /api/health` on port `5001` returned HTTP `200` with `status: ok` and `database: connected`.

## Request flow

Express applies Helmet, CORS, and a bounded JSON body parser before API routes. Unknown routes become a 404 `AppError`; the final error middleware maps application, Mongoose validation/cast, duplicate-key, and malformed-JSON errors to safe HTTP responses. Authentication, role enforcement, ticket controllers, and request validators are planned for later phases.
