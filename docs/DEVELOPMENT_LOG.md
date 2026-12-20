# Development Log

## 2026-12-20 — Phase 1: Requirements and setup

- Read the supplied assessment brief and recorded its features, security constraints, required documentation, testing requirements, and five user-reserved Code0 activities in `PROJECT_PLAN.md`.
- Inspected the workspace: no existing application files or project conventions were present; Git is on `main` with no commits.
- Checked the local toolchain: Node.js `v23.11.1`, npm `11.12.1`.
- Added the phased plan, proposed architecture, scope, assumptions, and environment snapshot to `PROJECT_PLAN.md`.
- No dependencies were installed, no database connection was made, and no application tests were run in this phase.
- Phase 2 began after explicit user approval.

## 2026-12-20 — Phase 2: Backend foundation and data model

- Added a root npm project with Express, Mongoose, dotenv, Helmet, and CORS dependencies. Installed versions: Express `5.3.0`, Mongoose `9.13.6`, dotenv `18.0.10`, Helmet `9.0.0`, and CORS `2.8.6`. npm reported zero known vulnerabilities in the install audit.
- Added `.env.example` with development settings and an Atlas URI placeholder; added `.gitignore` rules for environment secrets, dependencies, generated output, logs, and macOS metadata.
- Added environment loading/port validation, Mongoose connect/disconnect helpers, separate Express app and server entry point, graceful shutdown handling, and a database-aware `GET /api/health` route.
- Added the initial `User` schema with normalized unique email, role, timestamps, and `passwordHash` excluded from normal query/JSON output.
- Added the initial `Ticket` schema with unique generated public ticket ID, required ticket fields, embedded comments, timestamps, and list indexes. This is the draft for the required Code0 review; no Code0 use or edits have been claimed.
- Added centralized 404/error middleware with safe responses for application errors, malformed JSON, Mongoose validation/cast errors, and duplicate keys. Internal errors and database connection details are not sent to clients or printed.
- Checks: JavaScript syntax checks passed; model smoke check passed for defaults, generated ticket ID, password hash serialization, and invalid-ticket rejection; HTTP smoke check passed for disconnected health (`503`), unknown route (`404`), and malformed JSON (`400`); `git diff --check` passed.
- At that point in the development sequence, no MongoDB connection or database-backed tests were run because no development Atlas URI was available in the workspace. Phase 3 had not started; the next checkpoint was the user's CodeZero ticket-schema review, which was completed later as recorded below.

## 2026-12-20 — Phase 2 follow-up: Atlas configuration and startup verification

- Updated environment loading to read `server/.env` independently of the shell working directory. Required values are checked without printing them: MongoDB URI format, JWT secret presence/length, `NODE_ENV`, port, and client origin.
- Moved the sample configuration to `server/.env.example` and checked that Git ignores `server/.env` while leaving the example trackable. The `.gitignore` rules passed this check.
- Re-ran syntax and model smoke checks successfully. Config validation smoke checks passed for test-only valid settings and rejected missing JWT secret, malformed port, and invalid MongoDB URI; the captured validation errors contained no test secret. HTTP smoke checks passed using test-only values and no database connection; disconnected health remained `503`, unknown routes `404`, and malformed JSON `400`.
- Inspected only environment key presence, never values. The configured ignored file was at `server/src/.env`, not the documented `server/.env`; moved it to `server/.env` without reading or changing contents.
- `npm start` then connected to MongoDB Atlas and logged the API listening on the configured port (`5000`). A host-side request to that port reached the macOS Control Center/AirTunes responder instead of ResolveIT. For an unambiguous live verification, started the same Express app with the real Atlas settings and a temporary port override (`49152`); Mongoose connected and `GET /api/health` returned `200` with `database: connected`. The temporary process shut down cleanly.
- The first development-mode launch hit Node's watch limit (`EMFILE`) before app startup. Updated the dev script to watch only `server/src`; no further dev-mode result is claimed.
- At the end of this follow-up, no secrets had been printed, no CodeZero work had yet been performed, and Phase 3 had not started. Activity 1 was pending at that point and was completed later as recorded below.


### MongoDB Database Security Configuration

- Configured MongoDB Atlas database user privileges.
- Applied the principle of least privilege using the readWrite role.
- Restricted application access to the resolveit database.
- Configured network access for the current development IP address.
- Avoided exposing database credentials in source code.

**Purpose:** Improve database security by granting only the permissions required by the application.

## 2026-12-20 — Backend port default update

- Changed the backend fallback port and `server/.env.example` to `5001`, avoiding the host's macOS Control Center/AirTunes listener on port `5000`.
- Updated the architecture and Phase 2 status documentation. Earlier startup and health-check notes retain the ports used at the time of those checks.
- `server/.env` was not read or modified; the user will update its port setting manually. No credentials were exposed, the Ticket schema was not changed, and Phase 3 was not started.


### Backend Port Conflict
**Date:** 20 December 2026
**Problem:** The Express backend was configured to use port 5000, which was already occupied by the macOS Control Center/AirTunes service.
**Root Cause:** A local operating system service was using the same network port required by the backend.
**Solution:** Changed the backend default and environment example to port `5001`. The user updated the MongoDB Atlas IP Access List after the separate connection failure.
**Manual Verification (reported by the user):** Started the Express backend on port `5001` and requested `GET http://localhost:5001/api/health`.
**Result:** HTTP `200 OK`; response reported `status: ok` and `database: connected`.
**Evidence:** screenshots/05-health-api-verification.png

## 2026-12-20 — Phase 2 completion and CodeZero Activity 1

- The user completed the Ticket schema review with CodeZero using OpenRouter. CodeZero examined ten areas and made seven focused recommendations; the evaluation and each decision are recorded in `CODE0_USAGE.md`.
- The user accepted documentation-only improvements and manually updated the ticket ID generation comment and comments describing the purposes of the three existing indexes. The fields, validations, defaults, enums, timestamps, and index declarations were preserved. No CodeZero implementation of these manual comment changes is claimed.
- The user reported that MongoDB Atlas connectivity temporarily failed. They updated the Atlas IP Access List and confirmed connectivity was restored.
- Manual verification reported by the user: Express started on port `5001`; `GET /api/health` returned HTTP `200 OK` with `status: ok` and `database: connected`.
- Independent checks in this completion pass: `node --check server/src/models/Ticket.js` passed; no-database Mongoose validation and schema metadata checks passed; Git confirmed `server/.env` is ignored.
- No MongoDB CRUD operations, database-side index creation/inspection, or duplicate-key enforcement were tested. Phase 2 is complete; Phase 3 is awaiting approval.
