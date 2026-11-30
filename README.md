# StaffCheck

**Work accountability, simplified.**

This repository currently contains the StaffCheck interactive front-end prototype and an initial database design.

## Run locally
Open `index.html` in a modern browser. The prototype has no build step or external runtime dependencies.

## Prototype features
- Manager and employee demo modes
- Dashboard and team overview
- Employee directory
- Task creation, assignment and status tracking
- Reusable checklist templates
- Task completion and issue reporting
- Demo attendance clock-in / clock-out
- CSV report export
- Responsive desktop and mobile layout

## Important: prototype only
The current interface stores demo data in the browser's local storage. It does **not** yet provide shared cloud data, real authentication, invitation delivery, secure evidence uploads, production permissions, audit trails, notifications or payment processing. Different devices do not share data.

Do not use real employee, customer or confidential business information in this prototype. It is not ready for a live business pilot.

## Planned production architecture
- Next.js + TypeScript front end
- Supabase Auth and PostgreSQL
- Tenant-isolated Row Level Security (RLS)
- Private object storage for evidence
- Server-side invitation and task workflows
- Auditing, backups and operational monitoring
- POPIA-aligned privacy notices, retention and access controls

See [DATABASE_SCHEMA.sql](./DATABASE_SCHEMA.sql) for an initial schema blueprint. It is a starting point only; the security TODOs must be completed and tested before production use.

## Local preview
You can preview the interface by opening `index.html`. For public sharing, deploy only a reviewed build and avoid exposing any credentials or real data.
