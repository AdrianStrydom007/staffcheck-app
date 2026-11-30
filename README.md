# StaffCheck

**Work accountability, simplified.**

StaffCheck is currently an installable, mobile-friendly **prototype**. It includes manager and employee demo modes, task management, reusable checklists, attendance demo, issue reporting and CSV export.

## Preview and install

The app is packaged as a compressed HTML asset (app.html.gz) and loaded by the top-level index.html. Cloudflare Pages can host this repository as a static site.

See [DEPLOY_CLOUDFLARE.md](./DEPLOY_CLOUDFLARE.md) for the deployment steps. After deployment, open the HTTPS address in Safari on iPhone, tap Share, then **Add to Home Screen**.

## Prototype limitations — read before using

This is **not a production SaaS app**. Demo data is saved in the browser's local storage. It does not yet provide:
- Shared cloud data between devices or employees
- Real user authentication, business invitations or secure multi-tenant access
- Secure photo evidence uploads
- Production attendance controls, audit trails or notifications
- POPIA-ready retention, access and deletion workflows

Do not enter real employee, customer, payroll or confidential business information. Manager/employee switching is for demonstration only and is not access control.

## Next production milestone

Implement Supabase Auth and PostgreSQL, tenant-isolated Row Level Security, private evidence storage, server-side workflows, audit logging, backups and tested permissions. Complete a POPIA review before any real workplace pilot.
