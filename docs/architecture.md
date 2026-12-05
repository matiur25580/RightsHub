# RightsHub architecture baseline

## Workspace boundaries

- `apps/web`: React + TypeScript interface built with Vite.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB is the intended persistence layer; Mongoose is installed for future rights-domain persistence. No rights or licensing collections are claimed in this milestone.

## API conventions

- Version routes under `/api/v1`.
- Return structured JSON errors with stable machine-readable codes.
- Validate environment variables at process startup.
- Apply Helmet, bounded JSON parsing and explicit CORS origin.
- Keep health checks independent of MongoDB availability.

## Rights data handling

- Use synthetic assets, contracts and royalty examples in development and tests.
- Do not commit confidential agreements, personal data, copyrighted media without authorization, or secrets.
- Future evidence/document features should store controlled metadata and secure references, not arbitrary filesystem paths.
- License permissions should be explicit, versioned and auditable when implemented.

## Current limitations

This foundation does not yet provide authentication, organization tenancy, rights holders, asset registry, ownership shares, license agreements, territory/channel rules, renewals, royalty calculations, usage ingestion, reconciliation or analytics.
