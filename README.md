# StaffCheck

**Work accountability, simplified.**

This repository has been created as the private home for the StaffCheck project. The source prototype and database blueprint still need to be added.

## Intended prototype scope
- Manager and employee demo modes
- Dashboard and team overview
- Employee directory
- Task creation, assignment and status tracking
- Reusable checklist templates
- Task completion and issue reporting
- Demo attendance clock-in / clock-out
- CSV report export
- Responsive desktop and mobile layout

## Important: not ready for a live pilot
The existing prototype is a browser-local demo. It does not provide shared cloud data, real authentication, invitation delivery, secure evidence uploads, production permissions, audit trails, notifications or payment processing. Different devices do not share data.

Do not use real employee, customer or confidential business information in the prototype.

## Planned production architecture
- Next.js + TypeScript front end
- Supabase Auth and PostgreSQL
- Tenant-isolated Row Level Security (RLS)
- Private object storage for evidence
- Server-side invitation and task workflows
- Auditing, backups and operational monitoring
- POPIA-aligned privacy notices, retention and access controls

A database schema draft will be added after source upload. It must be reviewed, completed with RLS policies and tested for cross-tenant access before production use.
