# RightsHub

Digital content rights and licensing platform for managing intellectual property across channels and partners. It tracks ownership, license terms, permitted usage, territories, royalty rules, renewals and usage reports to help teams reduce rights conflicts and improve licensing transparency.

## Milestone roadmap

1. **Enterprise foundation** — delivered: typed MERN workspaces, validated configuration, secure API defaults, health checks, tests and CI.
2. **Identity and organization tenancy** — delivered: salted password hashing, short-lived access JWTs, rotating HttpOnly refresh sessions, organization provisioning, membership and role checks.
3. **Rights and asset registry** — delivered: tenant-scoped rights holders, content assets, ownership shares and evidence metadata references.
4. **License and agreement governance** — delivered: permitted uses, territories, term windows, lifecycle approvals and append-only approval events.
5. **Royalty and usage intelligence** — delivered: agreement-linked deterministic royalty rules, idempotent usage ingestion, effective ownership-share allocation and multi-currency reconciliation reporting.

## API, security and architecture documentation

- [API reference](docs/API.md) — implemented routes, methods, payloads, role access, lifecycle transitions, errors and pagination.
- [Security baseline](docs/SECURITY.md) — implemented safeguards, security boundaries and production limitations.
- [Security test matrix](docs/security-test-matrix.md) — P0/P1/P2 threats and remaining integration-test requirements.
- [Architecture](docs/architecture.md)
- [Identity and tenancy](docs/identity-and-tenancy.md)
- [Rights and asset registry](docs/rights-asset-registry.md)
- [License agreement governance](docs/license-agreement-governance.md)
- [Royalty and usage intelligence](docs/royalty-and-usage-intelligence.md)

## Local development

Requirements: Node.js 22+ and MongoDB. Copy `.env.example` to `.env`, set a unique `JWT_SECRET` (32+ characters), then run `npm install` and `npm run dev`.

The API listens on port 4000 and Vite on port 5173 by default. Run `npm run typecheck`, `npm test` and `npm run build` for validation.

Use synthetic rights and licensing data only. Do not commit confidential contracts, personal data or unlicensed media.

---

## Enterprise project guide

### Product positioning
Media and content teams coordinate works, creators, rights holders, territories, licenses, clearance, expiry, usage restrictions, royalties and evidence references.

### Capability map
- Rights management command center
- Work and asset registry
- Creator and rights-holder directory
- Territory and usage catalog
- License agreement register
- Clearance request workflow
- Rights expiry calendar
- Exclusive-right clearance conflict scan — on-demand overlap analysis for same-asset/right grants, exact territory/use intersections and review prioritization
- Usage and restriction review
- Royalty statement workspace
- Dispute and exception queue
- Rights evidence library
- Licensing audit and reporting

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery

The following 12 images are **illustrative dashboard mockups** arranged in a single vertical column. They are not captured screenshots of a running application, do not show live rights-holder or contract data, and do not imply features beyond the documented implementation.

### 1. Rights management command center

![Illustrative RightsHub rights management command center](docs/dashboard-illustrations/01-rights-command-center.svg)

An executive view of rights coverage, clearance risk, renewal exposure and the most important operational review queues.

### 2. Work and asset registry

![Illustrative RightsHub work and asset registry](docs/dashboard-illustrations/02-asset-registry.svg)

A catalog view connecting content assets, lifecycle status, ownership coverage and evidence metadata.

### 3. Creator and rights-holder directory

![Illustrative RightsHub creator and rights-holder directory](docs/dashboard-illustrations/03-rights-holder-directory.svg)

A tenant-scoped directory for creators, publishers, companies, estates and other rights holders.

### 4. Territory and usage catalog

![Illustrative RightsHub territory and usage catalog](docs/dashboard-illustrations/04-territory-usage.svg)

A controlled catalog view for territories, permitted uses, exclusivity and restrictions attached to grants.

### 5. License agreement register

![Illustrative RightsHub license agreement register](docs/dashboard-illustrations/05-license-register.svg)

An agreement register showing term windows, status, permitted uses, territories and independent approval state.

### 6. Clearance request workflow

![Illustrative RightsHub clearance request workflow](docs/dashboard-illustrations/06-clearance-workflow.svg)

A clearance workflow concept showing pending review, overlap warnings and the context needed for a legal decision.

### 7. Rights expiry calendar

![Illustrative RightsHub rights expiry calendar](docs/dashboard-illustrations/07-expiry-calendar.svg)

A renewal and expiry view organizing upcoming term ends and renewal-notice windows for licensing teams.

### 8. Usage and restriction review

![Illustrative RightsHub usage and restriction review](docs/dashboard-illustrations/08-usage-restrictions.svg)

A usage review concept showing permitted-use checks, territorial scope and restriction exceptions.

### 9. Royalty statement workspace

![Illustrative RightsHub royalty statement workspace](docs/dashboard-illustrations/09-royalty-statements.svg)

A royalty workspace summarizing usage events and deterministic royalty allocation by currency and rights holder.

### 10. Dispute and exception queue

![Illustrative RightsHub dispute and exception queue](docs/dashboard-illustrations/10-dispute-queue.svg)

An exception queue concept for high-priority rights overlaps, usage questions and review decisions.

### 11. Rights evidence library

![Illustrative RightsHub rights evidence library](docs/dashboard-illustrations/11-evidence-library.svg)

An evidence reference library for contract metadata, registrations, assignments and secure external references.

### 12. Licensing audit and reporting

![Illustrative RightsHub licensing audit and reporting](docs/dashboard-illustrations/12-licensing-audit.svg)

An audit and governance view showing agreement lifecycle events, responsible actors and rights-management history.

## Clearance conflict intelligence

RightsHub now includes an on-demand scan for potential conflicts among pending, approved and active license agreements. It flags overlapping exclusive grants only when the agreements share the same content asset and right type, overlap in time, and intersect in both territory and permitted use. `Worldwide` and `all` are wildcard scopes; other labels are compared exactly after normalization.

The scan reports overlap dates, affected agreements and severity for legal review. It is not a legal opinion, does not infer regional equivalence, and does not automatically block approvals or activation. See [license agreement governance](docs/license-agreement-governance.md) and [API reference](docs/API.md).
