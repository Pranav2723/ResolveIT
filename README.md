# ResolveIT

ResolveIT is a MERN IT helpdesk application. Employees can create and manage their own open tickets and follow ticket discussions. Administrators can view the full queue, assign tickets, manage the approved status lifecycle, comment, and delete tickets.

## Local development

Prerequisites: Node.js and npm, an authorized MongoDB Atlas database user, and network access allowed for the development host.

1. Install the root and client dependencies:

   ```sh
   npm install
   npm install --prefix client
   ```

2. Copy `server/.env.example` to `server/.env` and configure the MongoDB URI and JWT settings locally. Keep this file private; Git ignores `.env` files. Never put server secrets in the client.
3. Start the backend:

   ```sh
   npm run dev
   ```

   The backend defaults to port `5001` and exposes `GET /api/health`.
4. Start the frontend in another terminal:

   ```sh
   npm run dev --prefix client
   ```

   Open [http://localhost:5173](http://localhost:5173). This hostname matches the local CORS origin. The client API base defaults to `http://localhost:5001/api`.

The Atlas application database user should have database-specific `readWrite` on `resolveit` (`readWrite@resolveit`). This database permission is separate from the ResolveIT application roles.

## Accounts and authorization

Public registration creates an employee account and rejects a caller-supplied role. For development-only administrator provisioning, register a separate account normally, then have an authorized Atlas database administrator change only that account's role field from `employee` to `admin`. Sign out and back in and verify the administrator dashboard. There is no admin seed script. Never allow public registration to accept `admin`, because that would let unauthenticated users grant themselves privileged access. See [Authentication](docs/AUTHENTICATION.md) for the detailed procedure.

The frontend keeps the JWT and public user in React memory only. Reloading clears the session and requires login again. Backend authentication, ownership, and role middleware remain authoritative; frontend route checks only shape navigation.

## Tests and build

```sh
npm --prefix client test
npm test
npm --prefix client run build
git diff --check
```

Frontend tests cover validation, route/role helpers, and the form submission lock without rendering React components or making live API requests. Backend tests use in-memory model doubles and local HTTP listeners. These suites do not verify real MongoDB CRUD, indexes, or database concurrency. Manual integration observations are reported separately in [the development log](docs/DEVELOPMENT_LOG.md).

## Documentation

- [Project plan](docs/PROJECT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Authentication API and development admin provisioning](docs/AUTHENTICATION.md)
- [Ticket API](docs/TICKET_API.md)
- [Frontend architecture and instructions](docs/FRONTEND.md)
- [Development log, manual evidence, and verification](docs/DEVELOPMENT_LOG.md)
- [CodeZero reviews and evidence](docs/CODE0_USAGE.md)

The project is at the Phase 5 final pre-commit checkpoint. No Phase 6 work or deployment is included in this checkpoint.
