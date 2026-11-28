# SyncCommit Profiler implementation plan

The audited repository contains React/Vite/MUI, Express/MySQL and 20 canonical JSON-backed sections in `server/src/sections.js`. It currently edits the shared `my-profile` record behind optional Basic authentication. There are no user accounts or recruiter records. Existing records and canonical section IDs must remain intact.

1. Add users, hashed sessions, verification/reset tokens, profile ownership, onboarding and organization/workflow tables with additive SQL migrations. Leave the legacy profile unassigned until an explicit administrator migration.
2. Introduce cookie sessions, origin/CSRF checks, validation, rate limiting, employee ownership and verified organization boundaries.
3. Build the blue/white MUI public, authentication, employee and recruiter layouts. Preserve the canonical 20 modules; make Personal Summary the employee landing view without adding a module.
4. Persist onboarding, summary, every existing module, company details, jobs, shortlists, interviews, offers, notifications and enquiries through MySQL.
5. Provide SMTP with development-only mail capture, privileged account provisioning and MFA, audit logging and export/deletion requests.
6. Verify isolated security/workflow fixtures, production build and responsive browser flows. Document actual results and external prerequisites.
7. Prepare production Docker Compose, Nginx/TLS, environment templates, migrations, backups and deployment instructions. Hosting/domain will be supplied separately; do not publish prematurely.
