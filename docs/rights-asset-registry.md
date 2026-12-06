# Rights and asset registry

## Rights holders

- Organization-scoped holder records support individuals, companies, publishers, creators and estates.
- Optional email, website and external reference fields are metadata; contact details should be limited to business information necessary for rights administration.
- External references are unique within an organization when supplied.
- Inactive holders cannot receive new ownership allocations.

## Content assets

- Each organization has unique asset codes; asset codes are normalized to uppercase.
- Content types: video, audio, image, text, design, software and other.
- Asset lifecycle: draft, active and archived. Registry APIs scope every lookup and update to the authenticated organization membership.
- List endpoints support bounded pagination, text query, status and content-type filters.

## Ownership allocations

- An ownership record links one asset to one active rights holder in the same organization.
- Share percentages must be positive and no more than 100. Active allocations for a given right type cannot exceed 100% at validation time.
- Each record includes right type, territory and effective start/end dates.
- Ownership entries are unique per organization, asset, holder and right type. Correcting an existing entry requires an administrative data correction workflow; no destructive edit endpoint is exposed in this milestone.

## Evidence metadata

- Evidence records store label, category, notes and an HTTPS storage reference.
- The application does not upload, download, proxy or store agreements, registrations, media or other evidence files.
- The referenced storage system must enforce its own authentication, authorization, encryption, retention and access logging.

## Access control

- All registry reads require an authenticated active organization membership.
- Only owner, admin and rights_manager roles can create or modify rights holders, assets, ownership allocations and evidence metadata.
- Organization IDs are route selectors only; the server resolves membership and filters every database query by the resolved tenant.
- Cross-tenant asset and rights-holder identifiers return not found rather than exposing another tenant's records.

## Limits and follow-up

- Share-total validation is an application-level read/check/write and is not a serializable transaction under concurrent writers. Add a transactional or atomic allocation ledger before relying on it for legal close or royalty settlement.
- Evidence references are metadata pointers, not proof of authenticity or legal validity.
- The registry is not legal advice and does not adjudicate conflicting claims. Require qualified review for contracts, chain of title and territorial rights.
- Use synthetic records and licensed test material only.
