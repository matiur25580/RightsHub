# License agreement governance

## Agreement records

- An agreement is organization-scoped and references one active content asset and one active rights holder in the same tenant.
- A matching active ownership allocation for the same asset, holder and right type is required before a draft can be created.
- Agreements carry a tenant-unique code, title, right type, permitted uses, territories, restrictions, exclusivity, effective start/end dates and renewal notice window.
- End date must be later than start date. Agreement terms are validated at API boundaries.

## Review lifecycle

- Draft agreements can be edited and submitted for approval. Rejected agreements can be revised and resubmitted.
- Pending agreements can be approved or rejected by an owner, admin or licensing manager.
- The creator cannot approve or reject their own agreement.
- Approved agreements can be activated only inside their effective date window.
- Approved or active agreements can be terminated with a required reason.
- Submission, decision, activation and termination events are stored in a separate append-only approval-event collection.

## Access policy

- All endpoints require active organization membership resolved server-side.
- Owner, admin, rights_manager and licensing_manager can draft, edit, submit and activate agreements.
- Owner, admin and licensing_manager can approve/reject; creator self-review is prohibited.
- Agreement and approval queries are tenant-filtered. Client-provided organization identifiers never grant access.

## Limitations and controls

- Renewal reminders, automated expiry transitions, e-signature, external contract storage, legal redlining, conflict-of-rights analysis and accounting/royalty settlement are not implemented.
- Approval event records are append-only through this API but are not a cryptographically tamper-evident legal ledger.
- Agreement status changes and approval event inserts are not yet wrapped in a multi-document transaction. Production rollout should use transactional writes or an outbox to guarantee event/state consistency.
- This application does not provide legal advice. Use synthetic test data and obtain qualified legal review for real grants, territories, exclusivity and renewal clauses.
