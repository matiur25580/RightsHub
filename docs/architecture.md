# RightsHub architecture baseline

## Workspace boundaries

- `apps/web`: React + TypeScript interface built with Vite.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB/Mongoose persists accounts, organizations, memberships, sessions, rights holders, content assets, ownership allocations, evidence metadata, license agreements, approval events, royalty rules and immutable usage events.

## API conventions

- Version routes under `/api/v1`.
- Return structured JSON errors with stable machine-readable codes.
- Validate environment variables at process startup and untrusted payloads at route boundaries.
- Apply Helmet, explicit credentialed CORS, 1 MiB JSON body limit and disable the Express fingerprint header.
- Health endpoint confirms process liveness only; it does not check MongoDB readiness.
- See [API reference](API.md) for implemented routes, methods, payloads and authorization contracts.

## Security and rights data handling

- Passwords use scrypt with independent random salts.
- Access JWTs are short-lived HMAC-SHA256 tokens; protected requests also check persisted session and active account state.
- Refresh tokens are opaque random values, stored as SHA-256 digests and rotated atomically.
- Refresh cookies are HttpOnly, SameSite=Strict and Secure in production.
- Membership is resolved server-side for every organization-scoped request; role checks are enforced in API handlers.
- Rights holders, assets, ownership, licenses, approval events, royalty rules and usage events are tenant-scoped.
- Evidence references must use HTTPS; the API does not host or proxy evidence files.
- Use synthetic rights and licensing data. Do not commit confidential agreements, personal data or unlicensed media.

## Current limitations

No MFA/SSO, email verification, password reset, rate limiting, account lockout, invitations, key rotation, independent security review or database readiness probe. Ownership share validation can race under concurrent writers. Agreement status and approval event writes are not transactional. Append-only API records are not cryptographically tamper-evident. Royalty reporting does not execute payments, perform FX conversion or calculate tax/deductions.
