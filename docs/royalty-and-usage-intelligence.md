# Royalty and usage intelligence

## Royalty rules

- `GET /api/v1/royalties/:organizationId/rules` lists the organization's rules.
- `POST /api/v1/royalties/:organizationId/rules` configures one rule for an approved or active license. Only owners, admins and licensing managers may configure rules.
- Calculation methods:
  - `gross_percentage`: gross reported revenue × rate ÷ 100
  - `net_percentage`: net reported revenue × rate ÷ 100
  - `per_unit`: reported units × fixed amount per unit
- The calculated license royalty is multiplied by the licensed rights holder's effective ownership share for the usage date. Results are rounded to two decimal places.
- Currency is a required three-letter uppercase ISO-style code. A usage event must match the rule currency. No foreign-exchange conversion is attempted.
- A rule can be revised before the first usage event. Once usage is recorded, the rule is locked to preserve calculation reproducibility. Revised commercial terms should be represented by a new agreement.

## Usage ingestion and validation

- `POST /api/v1/royalties/:organizationId/usage` ingests one usage event. Owners, admins, licensing managers and finance members may ingest.
- Required fields: license ID, source event ID, event date, usage type, territory, units, gross revenue, net revenue and currency.
- The referenced agreement must be active and cover the event date, usage type and territory. The agreement must have a royalty rule and a matching effective ownership allocation for its licensed rights holder and right type.
- Net revenue cannot exceed gross revenue; units and revenue must be finite and non-negative (units must be positive). Future usage dates are rejected.
- The external event ID is unique within an organization. Replays return a conflict instead of creating a second event.
- Accepted usage records store the source-reported values and a snapshot of calculation method, rate, ownership share and calculated royalty. The API has no update or delete route for usage events.

## Reporting

- `GET /api/v1/royalties/:organizationId/usage` returns paginated usage events with optional license, currency and date filters.
- `GET /api/v1/royalties/:organizationId/reports` returns the default trailing-90-day report, or a supplied `from` and `to` range. It groups events and calculated royalties by currency, rights holder and license.
- Currency totals are never combined. Reporting includes event count, units, gross and net revenue, and calculated royalty amounts.

## Security and accounting boundaries

- Every route requires active organization membership resolved by server-side middleware. License, asset, rights-holder, ownership and rule lookups are organization-scoped.
- Usage events are immutable through the API and duplicate source event IDs are rejected. This is an application-level append-only design, not a cryptographically tamper-evident ledger.
- Royalty calculation is deterministic from the agreement rule, reported usage basis and effective ownership share. It does not determine tax, withholding, platform deductions, reserves, minimum guarantees, recoupment, caps, cross-collateralization or payment timing.
- This milestone does not ingest directly from third-party platforms, verify source reports, convert currencies, issue legally binding royalty statements, create invoices or execute payments. Reconciliation is limited to the usage records supplied by an authorized organization member.
- No participant, customer payment-card or confidential contract contents should be placed in usage metadata. Use synthetic rights and licensing data for development.
