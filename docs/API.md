# RightsHub API reference — Milestones 1–5

Base URL: `/api/v1`. All responses are JSON except successful logout (204). All organization-scoped endpoints require an access token and active persisted session plus active organization membership. The organization ID in the URL selects the tenant; the server resolves membership and uses that resolved organization ID for data access.

## Health

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/health` | Public | Returns `{ status: "ok", service: "rightshub-api", timestamp }`; process liveness only, not database readiness |

## Identity and organization tenancy

| Method | Path | Access | Request / result |
|---|---|---|---|
| POST | `/auth/register` | Public | `name,email,password,organizationName`; creates user, organization, owner membership and session; returns access token, user and organization |
| POST | `/auth/login` | Public | `email,password`; returns access token and user; sets refresh cookie |
| POST | `/auth/refresh` | Refresh cookie | Rotates refresh token and returns a new access token |
| POST | `/auth/logout` | Public/idempotent | Revokes the presented refresh session when present, clears cookie; 204 |
| POST | `/auth/logout-all` | Authenticated | Revokes all active sessions for current user; 204 |
| GET | `/auth/me` | Authenticated | Returns current user and active organization memberships |
| POST | `/auth/organizations` | Authenticated | `{ name }`; creates organization and owner membership |
| GET | `/auth/organizations/:organizationId/members` | Active member | Lists active members and roles |
| PATCH | `/auth/organizations/:organizationId/members/:userId/role` | Owner/admin | `{ role }`; role is admin, rights_manager, licensing_manager, finance or viewer |

Credentials require a valid email and password of 12–128 characters. Email is normalized lowercase. Registration name and organization name are 2–120 characters. Organization IDs are selectors, not authorization credentials.

## Roles and access policy

Roles: `owner`, `admin`, `rights_manager`, `licensing_manager`, `finance`, `viewer`.

| Capability | Permitted roles |
|---|---|
| Read rights registry, license agreements, royalty rules/usage/reports | Any active organization member |
| Create rights holders/assets, edit asset metadata/status, add ownership/evidence | owner, admin, rights_manager |
| Create/edit/submit/activate/terminate license agreements | owner, admin, rights_manager, licensing_manager |
| Approve/reject a pending license agreement | owner, admin, licensing_manager; creator self-approval is blocked |
| Configure royalty rules | owner, admin, licensing_manager |
| Ingest usage events | owner, admin, licensing_manager, finance |
| Manage membership roles | owner/admin; admin cannot grant admin and owner role is protected |

## Rights holder and content asset registry

All routes below are prefixed by `/rights`.

| Method | Path | Access | Request / behavior |
|---|---|---|---|
| GET | `/:organizationId/rights-holders?page=&limit=&q=` | Member | Active rights holders; paginated name search |
| POST | `/:organizationId/rights-holders` | Rights manager | `name,holderType`; optional `email,website,externalReference` |
| GET | `/:organizationId/assets?page=&limit=&status=&contentType=&q=` | Member | Tenant-scoped asset list and filters |
| POST | `/:organizationId/assets` | Rights manager | `assetCode,title,contentType`; optional description |
| GET | `/:organizationId/assets/:assetId` | Member | Asset detail with ownership and evidence metadata |
| PATCH | `/:organizationId/assets/:assetId` | Rights manager | Partial `title,description,status`; status draft/active/archived |
| POST | `/:organizationId/assets/:assetId/ownership` | Rights manager | `rightsHolderId,share,rightType,effectiveFrom`; optional `territory,effectiveTo` |
| POST | `/:organizationId/assets/:assetId/evidence` | Rights manager | `label,evidenceType,storageReference`; optional notes |

Holder types: individual, company, publisher, creator, estate, other. Asset types: video, audio, image, text, design, software, other. Asset code is normalized uppercase and unique per organization. Holder external reference, when supplied, is unique per organization.

Ownership share must be positive and no greater than 100. Active allocations for the same asset and right type are checked against a 100% total inside a MongoDB transaction. Each allocation atomically increments the parent asset's ownership revision before reading existing shares, serializing concurrent writers for that asset. If transactions are unavailable, the endpoint returns 503 `OWNERSHIP_TRANSACTIONS_REQUIRED` and does not create an allocation. Ownership end date, if supplied, must be after start date. Ownership entries are not editable/deletable through this API. Evidence types: contract_reference, registration, assignment, release, correspondence, other. Evidence storage references must use HTTPS. The API stores metadata only; it does not upload, download or proxy files.

## License agreement governance

All routes below are prefixed by `/licenses`.

| Method | Path | Access | Request / behavior |
|---|---|---|---|
| GET | `/:organizationId?page=&limit=&status=&q=` | Member | Paginated agreements with asset and rights-holder summaries |
| POST | `/:organizationId` | Rights/licensing manager | Create draft with agreement terms |
| GET | `/:organizationId/clearance-conflicts?from=&to=` | Member | On-demand scan for overlapping exclusive grants in a maximum 365-day window; returns exact-label territory/use intersections and completeness metadata |\n| GET | `/:organizationId/:licenseId` | Member | Agreement detail and ordered approval events |
| PATCH | `/:organizationId/:licenseId` | Rights/licensing manager | Edit draft/rejected agreement terms only |
| POST | `/:organizationId/:licenseId/submit` | Rights/licensing manager | Submit draft/rejected agreement for review |
| PATCH | `/:organizationId/:licenseId/decision` | Owner/admin/licensing manager | `{ decision: "approved"|"rejected", comment? }`; creator cannot review own agreement |
| POST | `/:organizationId/:licenseId/activate` | Rights/licensing manager | Activate approved agreement inside effective date window |
| POST | `/:organizationId/:licenseId/terminate` | Rights/licensing manager | `{ comment }`; reason required, minimum 5 chars |

Agreement creation fields: `agreementCode,title,assetId,rightsHolderId,rightType,permittedUses,territories,startsAt,endsAt`; optional `restrictions,exclusive,renewalNoticeDays`. Right types: copyright, master, publishing, performance, distribution, other. Permitted uses 1–30 entries; territories 1–100; restrictions up to 50. Agreement end must be later than start; renewal notice is 0–730 days. Asset, rights holder and effective ownership allocation must belong to the active tenant. Agreement code is unique per organization.

Lifecycle: draft → pending_approval → approved/rejected → active (approved and within term); approved or active can be terminated. Rejected agreements can be revised and resubmitted. Submission, review, activation and termination events are stored separately as approval history. Status and event writes are not currently a multi-document transaction.

## Royalty rules, usage ingestion and reporting

All routes below are prefixed by `/royalties`.

| Method | Path | Access | Request / behavior |
|---|---|---|---|
| GET | `/:organizationId/rules` | Member | Lists tenant royalty rules |
| POST | `/:organizationId/rules` | Owner/admin/licensing manager | `licenseId,calculation,rate,currency`; create/update rule before usage exists |
| POST | `/:organizationId/usage` | Owner/admin/licensing manager/finance | Ingest one validated usage event and return calculation snapshot |
| GET | `/:organizationId/usage?page=&limit=&licenseId=&currency=&from=&to=` | Member | Paginated immutable usage events |
| GET | `/:organizationId/reports?from=&to=` | Member | Currency-separated report, default trailing 90 days |

Calculation methods:
- `gross_percentage`: gross revenue × rate ÷ 100
- `net_percentage`: net revenue × rate ÷ 100
- `per_unit`: units × fixed amount per unit

Rule currency must be a three-letter uppercase code. Percentage rate cannot exceed 100; all rates are finite and non-negative. Rules can be revised before the first usage event; after ingestion they are locked.

Usage event fields: `licenseId,externalEventId,eventDate,usageType,territory,units,grossRevenue,netRevenue,currency`. Units must be positive; revenues non-negative and net cannot exceed gross. Future dates are rejected. The agreement must be active on the usage date, permit the usage type and territory, and have a matching currency rule and effective ownership allocation. Duplicate external event IDs are rejected within the organization. Each event snapshots calculation method, rate, ownership share and royalty amount. No FX conversion occurs. Reports group totals by currency, rights holder and license; currencies are never added together.

## Common errors, pagination and security

- Authentication: 401 `UNAUTHENTICATED` or `SESSION_INVALID`.
- Missing tenant/resource: 404, with route-specific codes such as `ORGANIZATION_NOT_FOUND` or `NOT_FOUND`.
- Role denial: 403 `FORBIDDEN`; lifecycle, duplicate and business conflicts: 409 with route-specific codes.
- Input validation: 400 `VALIDATION_ERROR` or a specific validation code.
- Unknown route: 404 `{ error: { code: "NOT_FOUND", message } }`.
- List pagination defaults to page 1 / limit 20 and caps limit at 100. Some reports/rule endpoints return non-paginated aggregates/lists.
- JSON request body limit is 1 MiB.

Passwords use scrypt with independent random salts. Access tokens are short-lived HMAC-SHA256 JWTs; protected routes additionally verify active persisted sessions and active users. Refresh tokens are opaque random values stored as SHA-256 digests and conditionally rotated. Refresh cookies are HttpOnly, SameSite=Strict, scoped to `/api/v1/auth`, and Secure in production. Helmet, explicit credentialed CORS and disabled Express fingerprint header are enabled.

## Boundaries and limitations

This API is not a legal title adjudication system or legal advice. Evidence URLs are metadata references only, not authenticity verification. Ownership allocation uses a transaction and an atomic parent-asset revision write to serialize concurrent allocations. MongoDB must run as a replica set or sharded cluster; standalone deployments receive 503 `OWNERSHIP_TRANSACTIONS_REQUIRED`. Agreement status and approval history writes are not transactional. Usage events are append-only through API routes, not cryptographically tamper-evident. Royalty calculations do not cover tax, withholding, platform deductions, reserves, minimum guarantees, recoupment, cross-collateralization, payment timing or execution. No third-party platform ingestion, FX conversion, invoice generation, payment execution, automated renewal reminders, e-signature, legal redlining or external storage proxy is implemented. Use synthetic rights and licensing data only.
