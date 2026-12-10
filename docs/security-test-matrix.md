# Security test matrix — RightsHub

| Priority | Risk / control | Existing implementation | Required additional assurance |
|---|---|---|---|
| P0 | Unauthenticated access | Current app tests cover representative rights, license and royalty endpoints | HTTP tests across every protected auth, rights, license and royalty route/method |
| P0 | Cross-tenant object access / organization route authorization | Membership is resolved server-side; rights and license routers now run organization middleware on the `/:organizationId` path so Express has populated route params; resource queries include tenant ID | Two-tenant integration tests for every ID-based read/write, populated reference and aggregate |
| P0 | Role escalation | Role gates on registry, agreement and royalty handlers; owner/admin membership constraints | Full role × endpoint matrix including finance, viewer and self-review |
| P0 | Forged JWT / malformed claims | Token verification unit tests; session and user are checked on protected requests | Malformed header/segments/claims, invalid signature, expiry, future iat, wrong token type and session revocation HTTP tests |
| P0 | License self-approval | Creator ID compared to authenticated user before decision | Database-backed self-approval and concurrent-review integration tests |
| P1 | Ownership over-allocation | Transactionally increments the parent asset revision, then checks and inserts shares in one transaction; concurrent writers serialize on the asset document | MongoDB replica-set integration test with concurrent writers and rollback/failure injection |
| P1 | Royalty duplicate ingestion | Organization-scoped unique external event ID and duplicate-key handling | Parallel duplicate ingestion and retry/idempotency integration tests |
| P1 | Royalty calculation integrity | Deterministic method and immutable calculation snapshot | Property/boundary tests for rounding, date boundaries, ownership effective periods and currency |
| P1 | Approval/event consistency | Separate approval event collection; append-only API routes | Failure injection around state/event writes; transactional/outbox guarantee |
| P1 | Evidence URL abuse | HTTPS validation; application does not dereference evidence URLs | SSRF invariant tests and independent authorization tests for referenced storage |
| P1 | Resource exhaustion | 1 MiB JSON cap, pagination caps and Zod array/field bounds | Auth/search rate limiting, fuzzing and query-time budget controls |
| P2 | Browser/session hardening | Helmet, explicit CORS, HttpOnly SameSite=Strict cookie, Secure in production | Validate deployed CSP, cookie topology, CSRF posture and security headers |
| P2 | Operational resilience | CI typecheck, test and build; process health endpoint | Database readiness, dependency audit gate, backups/restore, alerting, retention and incident exercises |

## CI validation commands

- `npm run typecheck`
- `npm test`
- `npm run build`

Unauthenticated HTTP tests verify middleware boundaries without requiring a database. Tenant isolation, role matrix, refresh lifecycle, concurrent ownership allocation, approval consistency and usage idempotency require isolated MongoDB integration tests.
