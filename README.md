# RightsHub

Digital content rights and licensing platform for managing intellectual property across channels and partners.

## Milestone roadmap

1. **Enterprise foundation** — typed MERN workspaces, validated configuration, secure API defaults, health checks, tests and CI.
2. **Identity and organization tenancy** — account registration/login, salted password hashing, short-lived access JWTs, rotating HttpOnly refresh sessions, organization provisioning, membership and role checks.
3. **Rights and asset registry** — planned: rights holders, content assets, ownership shares and evidence metadata.
4. **License and agreement governance** — planned: permitted uses, territories, term windows, restrictions and approvals.
5. **Royalty and usage intelligence** — planned: explainable royalty rules, usage ingestion and reconciliation reports.

See [identity and tenancy design](docs/identity-and-tenancy.md). Capabilities are represented as implemented only after delivery and validation.

## Local development

Requirements: Node.js 22+ and MongoDB. Copy `.env.example` to `.env`, set a unique `JWT_SECRET` (32+ characters), then run `npm install` and `npm run dev`.

The API listens on port 4000 and Vite on port 5173 by default. Run `npm run typecheck`, `npm test` and `npm run build` for validation.

Use synthetic rights and licensing data only. Do not commit confidential contracts, personal data or unlicensed media.
