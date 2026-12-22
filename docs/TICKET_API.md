# Ticket Management API

Ticket routes are mounted under `/api/tickets`. Every endpoint requires a valid Phase 3 Bearer token.

```http
Authorization: Bearer <signed-jwt>
```

The API uses the existing `Ticket` schema and does not accept client values for `ticketId`, `createdBy`, comments, or status during creation. Request and response examples use illustrative values.

## Roles and ownership

| Operation | Employee | Admin |
| --- | --- | --- |
| Create ticket | Yes; owner is taken from the token | Yes; owner is taken from the token |
| List tickets | Own tickets only | All tickets |
| Read ticket | Own tickets only | Any ticket |
| Edit title, description, category, priority | Own tickets while `Open` | Any ticket |
| Change status | No | Yes, subject to the lifecycle below |
| Assign or clear assignee | No | Yes |
| Add comment | Own ticket | Any ticket |
| Delete ticket | No | Yes |

An employee who requests another employee's individual ticket receives `403`. Employee list queries are always scoped to the authenticated user's `createdBy` ID, regardless of client filters. Assignment targets must be existing User records; an admin may clear an assignment by sending `null`. The existing schema references `User` without defining an assignee-role restriction, so assignment does not impose one.

## Ticket lifecycle

The user approved this Phase 4 business rule. Status strings match the existing Ticket schema exactly, and no schema fields or enum values were changed.

```text
Open ──> In Progress ──> Resolved ──> Closed
                          ^
                          └── In Progress (if the issue persists)
```

Only administrators can call the status endpoint. `Closed` is terminal. Repeating a request for the current status is an idempotent `200 OK` no-op. The controller reads the current status, validates the requested transition, then atomically updates with a MongoDB predicate matching both `_id` and that previously read status. If another writer changes the status first, the stale write does not apply and returns `409 Conflict` (unless the requested status is already current, in which case the result is a no-op).

## Endpoints

### Create a ticket

`POST /api/tickets`

Employee or admin. `createdBy` comes from the authenticated user; `status` starts as `Open`, `assignedTo` is `null`, comments start empty, and priority defaults to `Medium` when omitted.

Request:

```json
{
  "title": "Cannot access shared drive",
  "description": "The shared drive stopped appearing after the workstation restart.",
  "category": "Network",
  "priority": "High"
}
```

Success (`201 Created`):

```json
{
  "ticket": {
    "id": "65f012345678901234567890",
    "ticketId": "RIT-550E8400-E29B-41D4-A716-446655440000",
    "title": "Cannot access shared drive",
    "description": "The shared drive stopped appearing after the workstation restart.",
    "category": "Network",
    "priority": "High",
    "status": "Open",
    "createdBy": "65f012345678901234567891",
    "assignedTo": null,
    "comments": [],
    "createdAt": "2026-12-20T10:00:00.000Z",
    "updatedAt": "2026-12-20T10:00:00.000Z"
  }
}
```

### List tickets

`GET /api/tickets`

Employees receive only their own tickets. Admins receive all tickets unless filters are supplied.

Supported query parameters:

| Parameter | Values / behavior |
| --- | --- |
| `page` | Positive integer; default `1`, maximum `1000` |
| `limit` | Integer `1`–`100`; default `20` |
| `sortBy` | `createdAt`, `updatedAt`, `ticketId`, `title`, `priority`, or `status`; default `createdAt` |
| `sortOrder` | `asc` or `desc`; default `desc` |
| `status` | `Open`, `In Progress`, `Resolved`, or `Closed` |
| `category` | `Hardware`, `Software`, `Network`, `Account Access`, or `Other` |
| `priority` | `Low`, `Medium`, `High`, or `Critical` |
| `assignedTo` | A 24-character ObjectId, or `unassigned` |
| `search` | 1–100 characters; searches ticket ID, title, and description case-insensitively |

With the maximum `page=1000` and `limit=100`, the largest offset is `99,900`. Pagination remains bounded offset/limit pagination; cursor pagination is not implemented.

Example: `GET /api/tickets?status=Open&category=Network&page=1&limit=20&sortBy=createdAt&sortOrder=desc`

Success (`200 OK`):

```json
{
  "tickets": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

Unknown query fields, arrays/objects where scalar values are expected, invalid enums, invalid IDs, and out-of-range pagination return `400 Bad Request`. Search input is escaped before it is used in a MongoDB regular expression.

### Read ticket details

`GET /api/tickets/:id`

Employee owner or admin. `:id` must be a 24-character hexadecimal MongoDB ObjectId. Returns `200 OK` with `{ "ticket": { ... } }`; invalid IDs return `400`, missing IDs return `404`, and another employee's ticket returns `403`.

### Update permitted ticket fields

`PATCH /api/tickets/:id`

Employee owner or admin. Body may contain one or more of `title`, `description`, `category`, and `priority`. Employee updates are allowed only while the ticket is `Open`. Admins may edit these fields in any status.

```json
{
  "priority": "Critical"
}
```

Success (`200 OK`) returns `{ "ticket": { ... } }`. Empty bodies and unknown fields are rejected. `status`, `createdBy`, `assignedTo`, `ticketId`, and `comments` cannot be changed through this endpoint; use the dedicated admin status/assignment endpoints or comment endpoint.

### Update status

`PATCH /api/tickets/:id/status`

Admin only. Request body:

```json
{
  "status": "In Progress"
}
```

Success (`200 OK`):

```json
{
  "ticket": {
    "id": "65f012345678901234567890",
    "ticketId": "RIT-550E8400-E29B-41D4-A716-446655440000",
    "title": "Cannot access shared drive",
    "description": "The shared drive stopped appearing after the workstation restart.",
    "category": "Network",
    "priority": "High",
    "status": "In Progress",
    "createdBy": "65f012345678901234567891",
    "assignedTo": null,
    "comments": [],
    "createdAt": "2026-12-20T10:00:00.000Z",
    "updatedAt": "2026-12-20T10:05:00.000Z"
  },
  "statusChanged": true
}
```

For an idempotent request where the ticket already has the requested status, the same response shape returns `"statusChanged": false`. Allowed transitions are `Open` → `In Progress`, `In Progress` → `Resolved`, `Resolved` → `Closed`, and `Resolved` → `In Progress`. A valid enum value that violates this graph, a stale concurrent update, or an attempt to leave `Closed` returns `409 Conflict`. An invalid enum value returns `400 Bad Request`; an employee receives `403 Forbidden`; a nonexistent ticket returns `404 Not Found`.

### Assign or clear an assignee

`PATCH /api/tickets/:id/assignment`

Admin only. The assignee must be an existing user; send `null` to clear.

```json
{ "assignedTo": "65f012345678901234567892" }
```

or

```json
{ "assignedTo": null }
```

Success (`200 OK`) returns `{ "ticket": { ... } }`. Invalid IDs return `400`; unknown assignees return `404`; non-admins receive `403`.

### Add a comment

`POST /api/tickets/:id/comments`

Employee owner or admin. Comment body must be 1–3000 trimmed characters. Author ID is set from the authenticated user.

```json
{ "body": "I have restarted the workstation and will retest." }
```

Success (`201 Created`) returns `{ "ticket": { ... } }` with the appended comment. Unknown fields, including `author`, are rejected.

### Delete a ticket

`DELETE /api/tickets/:id`

Admin only. This permanently deletes the ticket and returns:

```json
{ "message": "Ticket deleted." }
```

Success is `200 OK`; an employee receives `403`; an invalid ID is `400`; a missing ticket is `404`.

## Validation rules

- Titles: trimmed, 3–120 characters.
- Descriptions: trimmed, 10–5000 characters.
- Categories: `Hardware`, `Software`, `Network`, `Account Access`, `Other`.
- Priorities: `Low`, `Medium`, `High`, `Critical`.
- Statuses: `Open`, `In Progress`, `Resolved`, `Closed`.
- Comment text: trimmed, 1–3000 characters.
- Ticket and assignee IDs: 24 hexadecimal characters.
- Request objects are strict; unrecognized fields are rejected. Ticket and comment responses are constructed from explicit field allowlists.

## Error responses

Express parses JSON bodies before the routes with a **100 KB** limit. A larger JSON request is rejected before authentication, validation, controller, or database work with **413 Payload Too Large** and this safe response:

```json
{ "error": { "message": "Request body is too large." } }
```

Errors use the centralized shape for other API failures:

```json
{
  "error": {
    "message": "Request validation failed.",
    "details": [
      { "field": "status", "message": "Invalid option: expected one of ..." }
    ]
  }
}
```

Common statuses are `400` for invalid request data, `401` for missing/invalid authentication, `403` for an authenticated user without permission, `404` for a missing ticket/assignee, `409` for lifecycle conflicts or stale concurrent status changes, `413` for a JSON body over 100 KB, and `500` for unexpected server errors. The 413 body is generic; it does not include request contents, parser internals, or a stack trace. Internal database details are not returned.

## Testing and limitations

Run the isolated suite from the repository root:

```sh
npm test
find server/src server/test -type f -name '*.js' -print0 | xargs -0 -n1 node --check
```

Historical Phase 4 verification reported 34 tests, then 39 tests after Activity 3. The latest verified suite reports 40 backend tests and 14 frontend tests (54 total), 0 failed, and 0 skipped. The additional backend regression covers oversized JSON and the safe 413 response. Tests use in-memory User and Ticket model doubles and temporary loopback HTTP listeners. Ticket CRUD, conditional writes, and status/employee-edit race scenarios are simulated; the tests do not contact Atlas or prove live MongoDB CRUD, driver behavior, index enforcement, or database-level concurrent updates. Real MongoDB integration remains untested and would require a separately authorized disposable database. Pagination uses bounded offset/limit queries. Authentication rate limits remain process-local as documented in `docs/AUTHENTICATION.md`.
