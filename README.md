<h1 align="center">ResolveIT</h1>

<p align="center">
  <strong>IT Helpdesk Ticket Management System</strong><br>
  An employee and administrator portal for reporting, tracking, and resolving workplace IT issues.
</p>

<p align="center">
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=20232A" alt="React"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 20 or newer"></a>
  <a href="https://expressjs.com/"><img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5"></a>
  <a href="https://mongoosejs.com/"><img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white" alt="MongoDB and Mongoose"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
</p>

<p align="center">
  <strong>Quick navigation</strong><br>
  <a href="#project-overview">Overview</a> ·
  <a href="#core-features">Features</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#installation">Setup</a> ·
  <a href="#application-screenshots">Screenshots</a> ·
  <a href="#api-endpoint-overview">API</a> ·
  <a href="#automated-tests">Tests</a> ·
  <a href="#ai-development-experience-with-code0">Code0</a> ·
  <a href="#documentation-index">Docs</a>
</p>

## Project overview

### Problem

Small teams often receive IT support requests through scattered messages. Ownership, priority, progress, and follow-up can be hard to track, and employees may not know whether an issue is being handled.

### Solution

ResolveIT provides authenticated, role-scoped ticket workflows through a React client and a JSON REST API. Employees manage their own tickets; administrators manage the global queue. MongoDB stores users and tickets through Mongoose.

### Core features

| Area | Functionality |
| --- | --- |
| **Authentication** | Employee registration and login with bcrypt password hashing and expiring JWTs. Public registration always assigns the employee role. |
| **Employee workspace** | Role-aware dashboard; create tickets; view, comment on, and edit owned tickets while Open; search, filter, and paginate the employee's scoped ticket list. |
| **Administrator workspace** | Global ticket queue; ticket editing; assignment and reassignment; status management; comments; and ticket deletion. |
| **Ticket lifecycle** | `Open → In Progress → Resolved → Closed`; `Resolved → In Progress` is allowed if an issue persists. `Closed` is terminal. Only administrators may change status, enforced by the backend. |
| **Security and validation** | Server-side input validation, ownership checks, role authorization, rate limiting, centralized safe errors, and a health endpoint. |
| **Experience and accessibility** | Responsive layouts, accessible form labels, inline validation messages, and status feedback. |

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, React Router, Vite, Tailwind CSS 4, Fetch API |
| Backend | Node.js, Express 5, Mongoose, Zod |
| Database | MongoDB Atlas / MongoDB |
| Authentication | bcryptjs, JSON Web Tokens, express-rate-limit |
| Security middleware | Helmet, CORS, centralized error handling |
| Automated tests | Node.js built-in test runner, in-memory model doubles |

## System architecture

The browser client is served at `http://localhost:5173` and sends JSON requests to the Express API at `http://localhost:5001/api`, matching the configured local CORS origin. Protected requests include a Bearer JWT held in React memory. Express validates and authenticates the request, applies role and ownership rules, then calls a controller and Mongoose.

```mermaid
flowchart LR
  subgraph Browser[Browser — React client]
    UI[Pages and components]
    Auth[Auth context and route guards]
    UI --> Auth
  end

  subgraph API[Express API — port 5001]
    Routes[API routes]
    Middleware[Validation, authentication, role and ownership checks]
    Controllers[Controllers]
    Models[Mongoose models]
    Routes --> Middleware --> Controllers --> Models
  end

  Auth -- "JSON + Bearer JWT in memory" --> Routes
  Models --> DB[(MongoDB)]
```

See [Architecture](docs/ARCHITECTURE.md) for request flow, model responsibilities, and security boundaries.

## Repository structure

```text
.
├── client/                 React/Vite frontend
│   ├── .env.example        Public API base URL example
│   └── src/                Routes, pages, components, auth, API, tests
├── server/                 Express/Mongoose backend
│   ├── .env.example        Server configuration template
│   ├── src/                Config, models, controllers, routes, middleware
│   └── test/               Backend HTTP and model-double tests
├── docs/                   Architecture, APIs, plans, test evidence, reviews
├── package.json            Backend development and repository test scripts
└── README.md
```

## Prerequisites

- Node.js `>=20.19.0` and npm.
- MongoDB Atlas or MongoDB access for local application use.
- An Atlas database user with database-specific `readWrite` access to `resolveit` (`readWrite@resolveit`) and a network rule allowing the development host.
- Git, if obtaining the repository through a Git checkout.

## Installation

From the repository root:

```sh
npm install
npm install --prefix client
```

## Environment configuration

Copy `server/.env.example` to `server/.env` and set the required MongoDB URI and private JWT secret. Keep `server/.env` out of version control. The example also documents the backend port, JWT lifetime, and CORS origin. The backend defaults to port `5001`.

Copy `client/.env.example` to `client/.env` only if the API base needs an override. `VITE_API_BASE_URL` is public browser configuration; never place passwords, database URIs, JWT secrets, or tokens in frontend environment variables.

| File | Variable | Purpose / example default |
| --- | --- | --- |
| `server/.env` | `NODE_ENV` | Runtime mode. |
| `server/.env` | `PORT` | API port; `5001` by default. |
| `server/.env` | `MONGODB_URI` | Private MongoDB connection URI. |
| `server/.env` | `JWT_SECRET` | Private signing secret; do not copy it into source or docs. |
| `server/.env` | `JWT_EXPIRES_IN` | Token lifetime; `1h` by default. |
| `server/.env` | `CLIENT_ORIGIN` | Browser origin; `http://localhost:5173` by default. |
| `client/.env` | `VITE_API_BASE_URL` | Public API base; `http://localhost:5001/api` by default. |

The checked-in Postman environment is a blank template. Populate credentials only in a private local Postman environment and do not export populated values.

## MongoDB setup

1. Create or select a MongoDB cluster and database named `resolveit`.
2. Create a database user whose permissions are limited to database-specific `readWrite` on `resolveit`.
3. Allow the development machine's IP in the Atlas network access list.
4. Put the connection URI into the local `server/.env` without sharing it.
5. Start the backend and check `GET http://localhost:5001/api/health`; a healthy response reports `status: "ok"` and `database: "connected"`.

The automated suite does not connect to MongoDB. Do not use the development database for unapproved destructive or integration tests.

## Start the backend

```sh
npm run dev
```

The API listens on port `5001` by default. `npm start` starts the non-watch server process.

## Start the frontend

In a second terminal:

```sh
npm run dev --prefix client
```

Open [http://localhost:5173](http://localhost:5173). Keep the hostname as `localhost` so it matches the default CORS origin.

## Application usage

1. Register an employee account at `/register` or sign in at `/login`.
2. Employees use `/dashboard` and `/tickets` to create, search, filter, view, comment on, and edit permitted tickets.
3. A development administrator is provisioned by registering a separate account normally, then having an authorized database administrator update only that account's role from employee to admin. Sign out and sign in again, then verify `/admin`. Public signup never accepts an administrator role.
4. Administrators use `/admin` and ticket details to assign tickets, manage status, and delete tickets.

There is no admin seed script. The controlled development-only procedure and rationale are in [Authentication](docs/AUTHENTICATION.md).

## Application Screenshots

The reviewed `docs/demo/login.png` capture shows the ResolveIT sign-in page and contains no credentials, tokens, personal information, connection strings, or internal ticket identifiers. Other local captures were reviewed but are excluded from the public submission because they show a personal display name, sample ticket content, or ticket identifiers. This is a static UI screenshot, not a recording or proof of a live workflow.

<p align="center">
  <img src="docs/demo/login.png" alt="ResolveIT sign-in page" width="960">
</p>

## API endpoint overview

All ticket routes and `/api/auth/me` require Bearer authentication. Role and ownership checks are enforced by the server.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API/database health |
| `POST` | `/api/auth/register` | Public | Register employee |
| `POST` | `/api/auth/login` | Public | Log in |
| `GET` | `/api/auth/me` | Authenticated | Read current public user |
| `POST` | `/api/tickets` | Authenticated | Create ticket |
| `GET` | `/api/tickets` | Authenticated | List scoped or global tickets |
| `GET` | `/api/tickets/:id` | Owner or admin | Read ticket |
| `PATCH` | `/api/tickets/:id` | Owner or admin | Edit permitted core fields |
| `PATCH` | `/api/tickets/:id/status` | Admin | Transition status |
| `PATCH` | `/api/tickets/:id/assignment` | Admin | Assign or clear assignee |
| `POST` | `/api/tickets/:id/comments` | Owner or admin | Add comment |
| `DELETE` | `/api/tickets/:id` | Admin | Delete ticket |

Full request/response contracts are documented in [Authentication API](docs/AUTHENTICATION.md) and [Ticket API](docs/TICKET_API.md). JSON request bodies are limited to 100 KB; larger bodies return a safe HTTP 413 response.

## Authentication and security

Passwords are hashed with bcryptjs. JWTs are signed and verified with configured algorithm, issuer, audience, and expiration. The frontend keeps the JWT in React memory only, so a page refresh requires login again. Backend middleware remains the security boundary; client route guards are for navigation only.

Registration rejects a caller-supplied role. Responses use public-field allowlists. Ticket inputs and query parameters are validated, search text is escaped, and ownership/role checks are applied server-side. See [Authentication](docs/AUTHENTICATION.md) and [Ticket API](docs/TICKET_API.md).

## Automated tests

| Test suite | Latest verified result | Test scope |
| --- | ---: | --- |
| Backend | **40 passed** | In-memory model doubles and temporary local HTTP listeners; no live MongoDB connection. |
| Frontend | **14 passed** | Helper-level tests; no React component rendering or browser automation. |
| **Combined** | **54 passed** | **0 failed, 0 skipped** in the latest verified regression run. |

Run from the repository root:

```sh
npm test
npm --prefix client test
npm --prefix client run build
find server/src server/test client/src -type f -name '*.js' -print0 | xargs -0 -n1 node --check
git diff --check
```

The production build and JavaScript syntax checks passed in the latest recorded verification. The latest dependency audit was reported as showing zero known vulnerabilities; it was not rerun during this documentation checkpoint. The added oversized JSON regression verifies HTTP 413, the generic response shape, no body echo, and no registration model calls. Automated tests also cover correctly signed expired JWT rejection, oversized search validation, and backend authorization/ownership rules. These are previously verified results; tests were not rerun for this README-only styling update.

Backend tests use in-memory model doubles and temporary local HTTP listeners, not live MongoDB. Frontend tests exercise helper functions and do not render React components or use a browser. See [API test report](docs/API_TEST_REPORT.md), [test plan](docs/TEST_PLAN.md), and [detailed test cases](docs/TEST_CASES.md).

## Postman collection

The collection and blank environment template are under `docs/postman/`. Import both into Postman, keep credentials and tokens only in a private local environment, and use only a separately authorized disposable backend/database for write tests. Cleanup requests are guarded to allow only tickets created in the current collection session.

The developer reported 69/69 requests passed in the original run, but screenshot review found discrepancies and missing evidence. Corrective screenshots verify several responses, while a genuine expired-token screenshot, `Retry-After` header evidence, current-session cleanup proof, some partial evidence, and screenshot redaction remain pending. The corrected 69/69 run is **not independently verified**. See [API test report](docs/API_TEST_REPORT.md) and [corrective testing guide](docs/CORRECTIVE_TESTING_GUIDE.md).

## AI development experience with Code0

I used the Code0 VS Code extension for user-led review checkpoints. I treated its recommendations as review input and checked decisions against the code and tests. Code0 did not edit the application or run the automated tests in Activities 1–4. Follow-up changes and test results are attributed separately in the [Code0 activity record](docs/CODE0_USAGE.md). The Phase 6.7.2 HTTP 413 defect and correction were identified and implemented by Codex, not Code0.

### Specific tasks performed using Code0

| Activity | Specific task | What the review covered and how its output was handled |
| --- | --- | --- |
| 1 | Mongoose Ticket schema review | Reviewed field types and validation, defaults and enums, timestamps, indexes, and ticket ID generation. The user accepted documentation-only comments; existing schema logic and index declarations were preserved. |
| 2 | Authentication and security review | Reviewed employee-only registration, password handling, JWT verification, authorization, rate limiting, error responses, and test coverage. Code0's review was read-only; subsequent engineering decisions and hardening are recorded separately. |
| 3 | Ticket API security review | Reviewed ownership and role enforcement, input validation and mass assignment, search and pagination, ticket lifecycle, and concurrency handling. Code0 did not implement the independently approved follow-up changes or run the tests. |
| 4 | Ticket creation form and frontend validation review | Reviewed the React ticket form, client-side validation, duplicate-submission behavior, access-control presentation, and error handling. The review was read-only; Code0 did not implement the submission lock or run tests. |
| 5 | Final application security and quality review | The developer reports a **PASS WITH RECOMMENDATIONS** outcome. The original Activity 5 report, prompt, and screenshots were not supplied in this workspace; the detailed independent assessment in the activity log is not attributed to Code0. |

The activity log preserves accepted, rejected, deferred, and independently verified recommendations, including the distinction between Code0 review findings and later Codex changes.

## Known limitations

- Login and registration rate limits are process-local and do not coordinate across instances.
- JWTs cannot be revoked before expiry; no account deactivation flow is implemented.
- Memory-only authentication is cleared on refresh.
- There is no user deletion API or user-directory endpoint; profile details are read-only.
- There are no automated live MongoDB integration tests, React component tests, or browser tests.
- There is no automated accessibility audit.
- A request that never settles can leave the ticket form submission lock held; timeout and cancellation behavior is not implemented.
- Atlas CRUD, index enforcement, and database-level concurrency remain unverified by the automated suite.

These are known limitations or deferred checks, not confirmed security bypasses. The developer-reported 69/69 Postman total is not independently verified as a corrected run. Phase 6 screenshots with unresolved evidence or redaction issues are excluded from the public submission; see the [API test report](docs/API_TEST_REPORT.md) for the remaining evidence gaps.

## Future enhancements

Potential follow-up work includes a shared rate-limit store, an explicit token revocation/session strategy, account deactivation, user-directory and profile APIs, request timeout/cancellation, cursor pagination where scale requires it, disposable-database integration tests, React DOM/browser coverage, automated accessibility testing, and persistent audit events.

## Documentation index

| Group | Documents |
| --- | --- |
| **Project** | [Project plan](docs/PROJECT_PLAN.md) · [Development log](docs/DEVELOPMENT_LOG.md) |
| **Architecture and API** | [Architecture](docs/ARCHITECTURE.md) · [Authentication API and development admin provisioning](docs/AUTHENTICATION.md) · [Ticket API](docs/TICKET_API.md) · [Frontend architecture](docs/FRONTEND.md) |
| **Code0 reviews** | [CodeZero review record](docs/CODE0_USAGE.md) · [Detailed CodeZero Activity 3 review](docs/reviews/CODE0_ACTIVITY_03_REVIEW.md) |
| **Testing** | [Test plan](docs/TEST_PLAN.md) · [Detailed test case catalog](docs/TEST_CASES.md) · [Manual testing guide](docs/MANUAL_TESTING_GUIDE.md) · [API testing report](docs/API_TEST_REPORT.md) · [Corrective testing guide](docs/CORRECTIVE_TESTING_GUIDE.md) |
| **Postman** | [Collection](docs/postman/ResolveIT.postman_collection.json) · [Blank environment template](docs/postman/ResolveIT.postman_environment.json) |

## Developer information

Prepared for the Frigga Cloud Software Developer Intern technical challenge. No developer name, contact address, deployment URL, license, or public repository URL has been verified in this project documentation, so none is published here.
