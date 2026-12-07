# RightsHub

Digital content rights and licensing platform for managing intellectual property across channels and partners. It tracks ownership, license terms, permitted usage, territories, royalty rules, renewals and usage reports to help teams reduce rights conflicts and improve licensing transparency.

## Milestone roadmap

1. **Enterprise foundation** — delivered: typed MERN workspaces, validated configuration, secure API defaults, health checks, tests and CI.
2. **Identity and organization tenancy** — delivered: salted password hashing, short-lived access JWTs, rotating HttpOnly refresh sessions, organization provisioning, membership and role checks.
3. **Rights and asset registry** — delivered: tenant-scoped rights holders, content assets, ownership shares and evidence metadata references.
4. **License and agreement governance** — delivered: permitted uses, territories, term windows, lifecycle approvals and append-only approval events.
5. **Royalty and usage intelligence** — delivered: agreement-linked deterministic royalty rules, idempotent usage ingestion, effective ownership-share allocation and multi-currency reconciliation reporting.

See [identity and tenancy design](docs/identity-and-tenancy.md), [rights and asset registry](docs/rights-asset-registry.md), [license governance](docs/license-agreement-governance.md) and [royalty and usage intelligence](docs/royalty-and-usage-intelligence.md).

## Local development

Requirements: Node.js 22+ and MongoDB. Copy `.env.example` to `.env`, set a unique `JWT_SECRET` (32+ characters), then run `npm install` and `npm run dev`.

The API listens on port 4000 and Vite on port 5173 by default. Run `npm run typecheck`, `npm test` and `npm run build` for validation.

Use synthetic rights and licensing data only. Do not commit confidential contracts, personal data or unlicensed media.
