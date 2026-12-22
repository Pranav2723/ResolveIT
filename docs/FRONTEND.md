# ResolveIT Frontend

## Stack and setup

The frontend is a standalone Vite app in `client/`, built with React, React Router, Tailwind CSS 4, and the Fetch API. It does not add a UI component library or an HTTP client dependency. Vite listens on `127.0.0.1:5173`; open it as `http://localhost:5173` to match the backend's default CORS origin. The backend remains on port `5001`.

```sh
npm install --prefix client
npm run dev --prefix client
```

The API base URL defaults to `http://localhost:5001/api`. To override it, copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL` to the desired API base. Vite exposes variables prefixed with `VITE_` to browser code, so only non-secret configuration belongs there. Do not put tokens, passwords, JWT secrets, or database connection strings in frontend environment files.

The backend defaults to port `5001`; open the development UI at [http://localhost:5173](http://localhost:5173) so its origin matches the backend's configured local CORS origin. For a development-only administrator account, follow the controlled account procedure in [Authentication](AUTHENTICATION.md). Public registration remains employee-only, and no admin seed script is provided.

## Directory structure

```text
client/src/
  App.jsx                   Route tree
  main.jsx                  BrowserRouter and AuthProvider bootstrap
  api/
    http.js                 Fetch client, JSON errors, Bearer header
    tickets.js              Ticket enums, filters, lifecycle helpers
  auth/
    AuthContext.jsx         In-memory authentication and API client
    ProtectedRoute.jsx      Authentication and role gate
    accessPolicy.js         Testable route access decisions
  components/
    Feedback.jsx            Loading, error, empty, and page title states
    StatusBadge.jsx         Status and priority badges
    TicketForm.jsx          Shared ticket create/edit form
    TicketTable.jsx         Ticket list rows
  layout/
    AppLayout.jsx           Responsive sidebar and top bar
    navigation.js           Employee/admin navigation choices
  pages/
    AccountPage.jsx         Read-only account details
    AuthPages.jsx           Login and public employee registration
    DashboardPage.jsx       Employee/admin summary dashboard
    NotFoundPage.jsx        Unknown route
    TicketDetailsPage.jsx   Details, comments, edits, admin actions
    TicketFormPage.jsx      New ticket workflow
    TicketListPage.jsx      Search, filters, and pagination
  utils/validation.js       Client-side API-aligned validation
  utils/submissionLock.js   Synchronous in-flight form submission guard
  __tests__/                Node built-in tests for policy/validation helpers
```

## Routes and roles

| Route | Access | Purpose |
| --- | --- | --- |
| `/login` | Public | Sign in with work email and password |
| `/register` | Public | Create an employee account; no role field is offered |
| `/dashboard` | Employee | Personal totals and recently updated tickets |
| `/admin` | Admin | Global queue totals and recently updated tickets |
| `/tickets` | Authenticated | Role-scoped ticket list, search, filters, pagination |
| `/tickets/new` | Authenticated | Create a ticket with server-owned Open status |
| `/tickets/:id` | Authenticated | Details, permitted edit, comments, and admin actions |
| `/account` | Authenticated | Read-only name, email, role, and creation date |

Unauthenticated users are sent to login. After login, users return to the route they requested when appropriate; otherwise employees go to `/dashboard` and admins to `/admin`. The React route guards and navigation improve usability only. The backend enforces all authentication, role, and ticket ownership rules.

## Authentication and token handling

The authentication context calls the existing `POST /api/auth/register` and `POST /api/auth/login` endpoints and retains the returned public user and Bearer token only in React memory. API calls attach `Authorization: Bearer <token>`. A `401` clears the current session and protected routes return to login. The current `GET /api/auth/me` endpoint is not used during client startup.

Memory-only storage prevents a token from persisting in localStorage or sessionStorage and means a browser refresh signs the user out. A successful script injection can still act during the active page lifetime. An HttpOnly cookie could reduce JavaScript token access but requires a coordinated backend cookie, SameSite, and CSRF design; that change is outside this frontend implementation. No credentials or secrets are embedded in the source.

Public registration sends only `name`, `email`, and `password`. The backend chooses `employee` and rejects a client-supplied role. Password validation is mirrored for user feedback, including at least 12 characters for registration and no more than 72 UTF-8 bytes; login requires a nonempty password but does not invent a different strength policy.

## Ticket API integration

`src/api/http.js` wraps `fetch`, JSON serialization, Bearer headers, and the backend's centralized `{ error: { message, details } }` response. It maps network failures to a safe user-facing message. `VITE_API_BASE_URL` is the only frontend runtime API setting.

| UI action | Existing API call |
| --- | --- |
| Create ticket | `POST /api/tickets` with `title`, `description`, `category`, `priority` |
| List/search/filter/page | `GET /api/tickets` with `page`, `limit`, `search`, `status`, `category`, `priority` |
| Read ticket | `GET /api/tickets/:id` |
| Edit ticket fields | `PATCH /api/tickets/:id` with allowed core fields |
| Add comment | `POST /api/tickets/:id/comments` with `body` |
| Admin status change | `PATCH /api/tickets/:id/status` with `status` |
| Admin assignment | `PATCH /api/tickets/:id/assignment` with user ID or `null` |
| Admin deletion | `DELETE /api/tickets/:id` |

The create form never sends status, creator, assignee, ticket ID, or comments. The server assigns the creator and its existing `Open` default. Employees may edit their own tickets while `Open`; the backend remains authoritative if access has changed since the UI loaded. A synchronous in-flight lock ignores repeated submit events while the first save promise is pending, while the button's busy state provides visible feedback. A request that never settles remains busy; request timeouts and cancellation are not implemented. Only admin details show assignment, status, and delete controls. The lifecycle UI follows `Open → In Progress → Resolved → Closed`, with `Resolved → In Progress` allowed and `Closed` terminal.

The backend has no user-directory endpoint, so an admin enters an existing 24-character user ID to assign a ticket. The account view is read-only because there is no profile update endpoint. Neither limitation changes the backend contract.

## Form validation and feedback

The create/edit ticket form and `utils/validation.js` share these client checks with backend validation: title 3–120 trimmed characters; description 10–5000 trimmed characters; category `Hardware`, `Software`, `Network`, `Account Access`, or `Other`; priority `Low`, `Medium`, `High`, or `Critical`. The description `maxLength` is a browser-side raw-character cap; the validator and backend trim before applying the 10–5000 bounds, so whitespace-only input is rejected. Field labels, `aria-invalid`, associated hint/error text, busy buttons, and form-level request errors are included. `role="alert"` provides the validation error announcement semantic; no separate live-region attribute is needed. Backend validation is still required and is not bypassed by these checks.

`ApiError` preserves HTTP status and the API's safe message. `ErrorMessage` displays that message, including the backend's authentication rate-limit response, so a second hardcoded 429 message is not required. If an employee's ticket status changes while its edit page is open, the backend rejects the stale edit; the form displays the API error. The page does not automatically refresh the ticket after that rejection.

Pages show loading, error, empty, and success feedback where an action has a result. The ticket list has server-backed search, status/category/priority filters, and previous/next pagination. Administrator status controls expose only legal next statuses; invalid, unauthorized, stale, or ownership-limited calls still receive backend enforcement.

## Tests and verification

The frontend uses Node's built-in test runner; it does not install a browser test framework. Tests cover credential/ticket validation, route access decisions, role-specific navigation helpers, trimmed description boundaries, and the in-flight submission lock used by the React form. They do not render components, mock API HTTP calls, or exercise a running API. The backend suite separately uses fake in-memory model doubles and loopback test listeners. That is simulated API behavior; no real MongoDB integration is claimed.

```sh
npm --prefix client test
npm --prefix client run build
npm test
rg --files client/src -g '*.js' | xargs -n1 node --check
git diff --check
```

For manual local UI integration, start the backend using its existing setup instructions, then run `npm run dev --prefix client` and open `http://localhost:5173` so the browser origin matches the configured local CORS origin. This manual flow should use a separately authorized local or disposable test setup. Do not use the production or development Atlas database for unapproved testing. The Phase 5 test/build results and CodeZero Activity 4 review/follow-up are in `docs/DEVELOPMENT_LOG.md` and `docs/CODE0_USAGE.md`.

## Current verification status and limitations

Application development is complete. The latest verified automated baseline is 40 backend tests plus 14 frontend helper tests (54 total, zero failed and zero skipped), with a successful Vite production build and JavaScript syntax checks. The oversized JSON regression is included in the backend count and confirms HTTP 413, safe response content, no submitted-body echo, and no registration model calls. Backend tests use in-memory model doubles and loopback listeners; frontend tests do not render components or run in a browser. The 69/69 Postman result remains developer-reported and is not independently certified as a corrected complete run; current evidence gaps are tracked in [the API test report](API_TEST_REPORT.md).

Known limits include memory-only token state (refresh requires login), no early JWT revocation, process-local rate limits, no user deletion or directory endpoint, no automated live MongoDB integration, no browser/React component tests, no automated accessibility audit, and no request timeout or cancellation. A never-settling save request can leave the submission lock held. Developer-reported manual UI and responsive/accessibility checks are distinguished from screenshot-confirmed page states and automated helper tests in [the development log](DEVELOPMENT_LOG.md). CodeZero review and independent Codex decisions are recorded in [CodeZero usage](CODE0_USAGE.md).

Final submission preparation remains pending until expired-token, `Retry-After`, guarded cleanup, and partial Postman evidence are resolved, screenshots are redacted, and a repository-wide sensitive-information audit is completed. This documentation checkpoint does not certify the repository as safe to push.
