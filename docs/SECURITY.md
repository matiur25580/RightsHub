# RightsHub security baseline

## Implemented safeguards

- Helmet security headers, explicit credentialed CORS origin, disabled Express fingerprint and 1 MiB JSON body limit.
- Startup environment validation and Zod request validation across identity, rights, license and royalty routes.
- Scrypt password hashing with independent random salts and normalized unique email identity.
- Short-lived HMAC-SHA256 access JWTs; protected requests validate token, persisted non-revoked/unexpired session and active account.
- Opaque random refresh tokens stored only as SHA-256 digests; conditional atomic token rotation; logout and logout-all revocation.
- Refresh cookie is HttpOnly, SameSite=Strict, scoped to auth endpoints and Secure in production.
- Server-resolved active organization membership; client-provided organization ID is a selector only.
- Role gates for rights management, license creation/review and royalty configuration/ingestion.
- Same-tenant validation for asset, rights holder, ownership, license and usage references.
- License creator cannot approve/reject own agreement.
- Effective date, territory, permitted-use, currency and ownership-share checks before royalty ingestion.
- Organization-scoped unique indexes for asset codes, agreement codes, external usage IDs, holder references and membership.
- HTTPS-only evidence storage references; no file upload, download, proxy or remote fetch.
- Bounded pagination, request field/array limits and append-only API behavior for ownership, evidence, approval history and usage records.

## Material limitations and production follow-up

- No MFA/SSO, email verification, password reset, rate limiting, account lockout, invitations, managed key rotation or refresh-token family replay detection.
- Organization provisioning uses compensating cleanup rather than a cross-document transaction.
- Ownership-share total validation is a read/check/write and can over-allocate under concurrent writers; use transaction/atomic ledger controls before legal settlement.
- Agreement status changes and approval event inserts are not transactionally coupled; introduce transactions or an outbox before relying on complete legal audit history.
- Append-only routes are not cryptographically tamper-evident or legally retained.
- Evidence references are not proof of authenticity; referenced storage must independently enforce authorization, encryption, retention and access logging.
- Royalty calculations are deterministic for stored inputs but are not an accounting ledger or payment/FX/tax system.
- Health endpoint confirms process liveness only, not database readiness.
- SameSite=Strict refresh cookie assumes same-site web/API topology; cross-site deployment requires explicit CSRF and cookie review.
- Configure a unique high-entropy JWT secret (32+ characters), HTTPS, restricted MongoDB access, managed secrets, backups, monitoring and retention controls before production.
- Do not use confidential contracts, real rights-holder personal data or unlicensed media until deployment controls are independently reviewed.

CI passing is regression evidence, not a penetration test, legal compliance assessment or production security certification.
