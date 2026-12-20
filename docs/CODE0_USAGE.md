# CodeZero Usage Log

## Activity 1 — Mongoose Ticket Schema Review

**Date:** 20 December 2026  
**Phase:** Phase 2 — Backend foundation  
**Tool and provider:** CodeZero VS Code extension using OpenRouter  
**Reviewed file:** `server/src/models/Ticket.js`

### Purpose and review findings

The review covered ten requested areas. CodeZero's overall assessment was that the schema was generally well-constructed, with proper field constraints, types, enum restrictions, defaults, timestamps, and indexes. It also identified these gaps or decisions for later work:

1. Required fields and their length constraints were present.
2. Field types matched the intended ticket and comment data.
3. Category, priority, and status enums were defined.
4. The ticket ID, priority, status, assignee, and comments had defaults.
5. `createdBy` and `assignedTo` used `User` ObjectId references, but the schema did not verify that referenced users exist.
6. Embedded comments had a suitable structure, with `createdAt` but no `updatedAt`.
7. Ticket timestamps were enabled; comment timestamps intentionally tracked creation only.
8. Three indexes were declared; CodeZero suggested an additional status-only index.
9. Ticket IDs used UUID-based generation and a unique index; CodeZero suggested an additional pre-save check.
10. The remaining maintainability and integrity concerns were evaluated against current product scope rather than applied automatically.

### Seven recommendations and decisions

| CodeZero recommendation | Decision | Reason / follow-up |
| --- | --- | --- |
| Add a pre-save ticket ID uniqueness check. | Rejected. | The extra query cannot prevent concurrent races. Keep UUID generation and the MongoDB unique index. No database duplicate-key enforcement test was run. |
| Add a single-field status index. | Rejected for now. | The existing compound index begins with `status`, which supports status-prefix queries. No index performance benchmark was run. |
| Add `updatedAt` to comments. | Deferred. | Comment editing is not currently required. Preserve the existing created-at-only comment timestamp. Revisit if comment editing enters scope. |
| Validate user existence in a pre-save hook. | Deferred to API/service work. | Validate reference existence and authorization in the service/controller layer when those flows are implemented; do not add database lookups to this schema hook. |
| Review the description minimum length. | Reviewed; retained. | Keep the existing minimum of 10 characters. Make frontend validation match when the ticket form is implemented. |
| Consider unique ticket titles. | Rejected. | Different users can report similar issues, so titles must remain non-unique. |
| Document index purposes and ticket ID generation. | Accepted as documentation-only work. | The ticket ID strategy comment and purpose comments above the existing index declarations were manually updated. No index options were changed. |

CodeZero also noted that Mongoose uses `isModified()` rather than `modified()` where modification checks are needed. No hook or modification check was added as part of this review.

### Manual changes and schema boundary

After reviewing the suggestions, the user manually applied documentation comments explaining UUID-based ticket ID generation and the purpose of each existing index. CodeZero's suggested additions to index options were not kept because index options affect database configuration. No CodeZero implementation of the retained comments is claimed here.

The current model preserves its existing fields, validation rules, defaults, enums, timestamp settings, and three index declarations. No pre-save hooks, new validators, or indexes were added. The current source and review evidence show the changes are comments only.

### Verification and limits

- The user manually ran `node --check server/src/models/Ticket.js`; it passed.
- The user inspected the existing index declarations.
- Independent verification for this completion pass: `node --check` passed, a no-database Mongoose model validation smoke check passed, and runtime schema metadata matched the existing enum values and three index declarations.
- This workspace has no Git commits, so no committed pre-review file is available for a before/after `git diff`. The preservation review used the current model, saved review screenshots, and runtime schema metadata.
- No MongoDB CRUD operation, live index creation/inspection, or duplicate-key enforcement test was run. Declaring a unique index in the model is not evidence that database enforcement was exercised.
- The successful health check confirms connectivity at that time; it is not a CRUD or index test.

### Evidence

Screenshots are stored in `docs/screenshots/`, including `code0-01-review-findings.png`, `code0-01-recommendations.png`, `code0-01-engineering-decisions.png`, `code0-01-suggested-code.png`, `code0-01-corrected-index-change.png`, `code0-01-rejected-index-change.png`, and `code0-01-syntax-verification.png`.
