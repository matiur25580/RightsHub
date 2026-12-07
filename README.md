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
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![RightsHub — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Rights management command center** — A concept view showing the workflow context, operational signals and review priorities for rights management command center.
2. **Work and asset registry** — A concept view showing the workflow context, operational signals and review priorities for work and asset registry.
3. **Creator and rights-holder directory** — A concept view showing the workflow context, operational signals and review priorities for creator and rights-holder directory.
4. **Territory and usage catalog** — A concept view showing the workflow context, operational signals and review priorities for territory and usage catalog.
5. **License agreement register** — A concept view showing the workflow context, operational signals and review priorities for license agreement register.
6. **Clearance request workflow** — A concept view showing the workflow context, operational signals and review priorities for clearance request workflow.
7. **Rights expiry calendar** — A concept view showing the workflow context, operational signals and review priorities for rights expiry calendar.
8. **Usage and restriction review** — A concept view showing the workflow context, operational signals and review priorities for usage and restriction review.
9. **Royalty statement workspace** — A concept view showing the workflow context, operational signals and review priorities for royalty statement workspace.
10. **Dispute and exception queue** — A concept view showing the workflow context, operational signals and review priorities for dispute and exception queue.
11. **Rights evidence library** — A concept view showing the workflow context, operational signals and review priorities for rights evidence library.
12. **Licensing audit and reporting** — A concept view showing the workflow context, operational signals and review priorities for licensing audit and reporting.
