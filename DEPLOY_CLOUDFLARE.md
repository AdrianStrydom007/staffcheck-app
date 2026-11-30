# Deploy StaffCheck for free with Cloudflare Pages

This repository contains a static HTML Progressive Web App prototype. Cloudflare Pages supports private GitHub repositories and automatic deployment on pushes.

## Create the site

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Choose **Create application → Pages → Connect to Git**.
3. Connect your GitHub account and grant access to the private repository AdrianStrydom007/staffcheck-app.
4. Select the repository and choose **Begin setup**.
5. Use these settings:

| Setting | Value |
|---|---|
| Project name | staffcheck-app |
| Production branch | main |
| Framework preset | None |
| Build command | Leave blank (or exit 0) |
| Build output directory | . |
| Root directory | / (repository root) |

6. Select **Save and Deploy**. Cloudflare will provide an HTTPS pages.dev address.

## Install on iPhone

1. Open the new HTTPS address in Safari.
2. Tap Share.
3. Choose **Add to Home Screen**, then Add.

## Important

The prototype stores demo information only in the browser on that device. It has no shared database or real authentication. Do not use real employee data or treat the manager/employee demo switch as a security boundary. A secure Supabase backend, tested row-level security, private evidence storage, audit logs, backups and POPIA review are still required before a real staff pilot.

Cloudflare static HTML deployment instructions: https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
