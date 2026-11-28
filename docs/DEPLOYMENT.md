# Deploying SyncCommit Profiler

## Current delivery status

Source, production build, additive migration, production Compose and Nginx configuration are prepared. The isolated MySQL API suite and Chromium browser workflows were executed locally. No public website, DNS record, certificate, hosting account or SMTP provider has been provisioned. This is not a verified live deployment.

Update, 22 November 2026: the additive migration was applied to employee_profile through the dedicated migration account. All 16 tables were verified and existing profile records preserved. Runtime credentials remain restricted. The shared loader reads server/.env and then fills missing settings from repository-root server.env; both credential files are excluded from deployment artifacts. See migration-verification-2026-11-22.md for the fresh 47-test verification. On another host, supply dedicated migration credentials and run `npm run db:migrate`; do not give the runtime account schema privileges.

## Existing host deployment

1. Back up the existing database before any schema work. Keep the old build and configuration for rollback.
2. Use Node 22.12+ and MySQL 8.0+. Install with `npm ci`. Supply the existing application DB connection through server/.env or runtime environment.
3. For a new database run `npm run db:setup`; for either new or existing databases run `npm run db:migrate` with separate migration credentials. SQL uses the selected database, never a hardcoded USE statement. It creates missing tables only and does not drop, truncate or rewrite employee sections.
4. Set NODE_ENV=production, HOST=0.0.0.0, APP_URL=https://your-domain, CLIENT_ORIGIN=https://your-domain, and SMTP_HOST/SMTP_PORT/SMTP_SECURE/SMTP_USER/SMTP_PASSWORD/MAIL_FROM. Use port 587 with STARTTLS or 465 with SMTP_SECURE=true. Test mail deliverability and configure SPF/DKIM/DMARC with your provider.
5. Run `npm run build`, then `npm start` under your host's service supervisor. Startup checks database availability and requires HTTPS APP_URL and SMTP configuration. Startup does not run DDL or rebuild assets.
6. Terminate HTTPS at your host or use deploy/nginx.conf. Set TRUST_PROXY=1 only with exactly one trusted reverse proxy and keep port 4000 inaccessible directly from the internet. Keep MySQL private.
7. Set DNS to the host, install a trusted TLS certificate and verify HTTPS, signup verification, reset mail, onboarding, approval, candidate consent, job application, interview/offer notifications and logout on the real domain. `VERIFY_URL=https://your-domain npm run verify` performs read-only boundary checks (use the equivalent environment syntax in PowerShell).
8. Create the administrator through `npm run admin:create`, passing JSON with email, name and password on stdin. Store its one-time TOTP secret in an authenticator. Sign in at /login, expand Administrator sign-in and provide the current code. /admin is restricted on the server.

For an existing profile: create and verify the correct employee account, then explicitly run `node scripts/link-legacy-profile.mjs` with `{ "email": "owner@example.com", "slug": "my-profile" }` on stdin. This assigns the old record without changing any section content. Existing populated profiles bypass onboarding after this explicit ownership assignment. They remain hidden from recruiter search until the owner opts in. No public signup can claim an old shared profile.

## Production Docker Compose

Copy `.env.production.example` to an uncommitted `.env.production`. Replace all placeholder values and supply the trusted certificate/key paths. Keep DB_NAME and DB_USER as SQL identifiers. The Docker image never embeds environment files, local test databases, TLS private keys or workspace credentials.

```sh
docker compose --env-file .env.production -f compose.production.yml config --quiet
docker compose --env-file .env.production -f compose.production.yml up --build -d
docker compose --env-file .env.production -f compose.production.yml ps
docker compose --env-file .env.production -f compose.production.yml logs --tail=100 app
```

On an empty volume, the MySQL image selects MYSQL_DATABASE, applies baseline and additive schema, then restricts the application account to SELECT/INSERT/UPDATE/DELETE. Neither MySQL nor the Node port is published to the host. Nginx alone publishes 80/443. The app runs without root, with a read-only filesystem and health check.

**Existing volumes do not rerun initialization scripts.** Apply `002-platform.sql` using a privileged migration account and explicitly check runtime grants. Never remove a database volume to force initialization. The supplied `docker-compose.yml` is a separate local database convenience configuration and is not the production stack.

Docker Compose configuration parsing passed locally. The Docker daemon was unavailable; image building, container startup, Nginx TLS and container health were not run. Verify these on the hosting machine before serving traffic.

## Database backups and rollback

Use the managed database's encrypted automated backups and point-in-time recovery where available. For a logical backup, use mysqldump with a dedicated backup account and a protected option file, not a password on the command line:

```sh
mysqldump --defaults-extra-file=/secure/backup.cnf --single-transaction --routines --triggers employee_profile > employee_profile-backup.sql
mysql --defaults-extra-file=/secure/restore.cnf restored_profile < employee_profile-backup.sql
```

Create the restore database first. Test restore into a different database and validate row counts and critical profile JSON. Store encrypted backups away from the host; restrict access and define retention. Bash redirection examples above should be run in an appropriate shell; use your managed backup tooling on Windows.

The migration is additive and idempotent, but MySQL DDL auto-commits. A failure can leave some new tables present; correct privileges and rerun. Roll back the application build first. Do not drop the new tables to roll back after users have registered. For data recovery, restore a tested backup into a separate database before switching connections. Legacy API clients need migration: the unauthenticated shared /api/profile editor has been deliberately retired.

## Security and operations

- Database-backed hashed sessions, HttpOnly cookies, SameSite=Lax, production Secure cookies, expiration, logout invalidation and password-reset session revocation.
- scrypt password hashes with random salts; public roles are restricted to employee/recruiter; administrators require TOTP.
- Parameterized SQL, Zod input validation, canonical section allowlist, origin/Fetch Metadata checks and per-session CSRF tokens for writes.
- Request/credential throttling uses process-local counters. Deploy a single API replica initially. For multiple replicas, configure a shared rate-limit store before scaling; sessions and mail queues are already database backed.
- Recruiter APIs require company approval; all hiring records are scoped to the owning organization. Candidate search excludes compensation, personal contacts and all unlisted fields. Consent withdrawal removes the candidate summary from search and pipeline responses.
- Runtime app permissions exclude DDL. Only the migration process gets schema permissions. Keep root/admin credentials out of runtime deployment variables and remove them from local .env after provisioning.
- Notifications persist immediately and queue SMTP delivery in mail_outbox. The worker processes one message per 10-second tick, retries failures every five minutes up to eight attempts, and supports locking between replicas. Monitor exhausted rows (`attempts >= 8`) and manually retry after resolving the provider error. Delivery is at least once; a provider success followed by a database outage can produce a duplicate notification email.
- Direct verification/reset email is required to finish those requests. If verification delivery fails after account creation, use Resend verification email. Development-only mail capture appears in the API process console and is never served through an HTTP endpoint.
- Expired sessions/auth tokens are cleaned by the email worker. Structured audit events record privileged actions and candidate searches. HTTP request logs exclude query strings, passwords and token contents.
- Monitor health, non-2xx rates, DB saturation, failed logins, SMTP queue backlog and backups. Restrict log access and set host log rotation/retention. No monitoring vendor or compliance certification is claimed.

## Privacy, deletion and retention

Salary/contact data are excluded from discovery and resume exports. Employee account exports include their own profile, account details and notifications. Resume print/export uses stored professional facts, never generated achievements. Manual summary values take precedence; only blank values derive from original Overview, summary, skills, projects, the first education record, and non-overlapping valid employment month intervals. Derived values are response-only; editing and saving them turns them into explicit saved values. The first education record is used rather than guessing degree rankings.

Deletion requests immediately disable discovery. Administrators can permanently erase a requested employee account from /admin after confirmation; the transaction removes profile sections, sessions/tokens, notifications, pipeline entries, interviews and offers associated with that candidate. Audit events are pseudonymized and a deletion event is retained. Backups age out under the operator's retention policy. Historical contact enquiries and manually entered free-text recruiter notes outside linked candidate records require an operator review for identifying content.

The operator must define and publish its contact address, jurisdiction, retention periods and incident process before public launch. The in-app policy/terms explain this remaining requirement and must be reviewed for the hosting business. No regulatory certification is asserted.

## Tests

Tests need an isolated MySQL server; they refuse arbitrary database names and use only `synccommit_test` / `synccommit_test_browser`. They never read server/.env database credentials. Set TEST_DB_PORT/TEST_DB_USER/TEST_DB_PASSWORD if needed. For example, use a disposable Docker MySQL 8.4 instance bound only to 127.0.0.1:33316, with a dedicated test password, or initialize a separate local mysqld data directory. Do not point TEST_DB_PORT at a production database server.

```sh
npm test
npm run build
npm run test:e2e
npm run check
```

Playwright tests serve the production frontend build against actual Express/MySQL on 127.0.0.1:4011. They cover widths 375, 768, 1024, 1440 and 1920, navigation/drawer, exact summary row count, 20 employee and 8 recruiter navigation items, onboarding draft persistence, summary/module saves and recruiter job persistence. Screenshots go to ignored test-results/. The test preview fixture's shutdown handler is defined only in tests/preview-server.mjs and is never included in the production server.

## Deliberate limits and remaining integrations

The canonical repository has different modules from the illustrative brief; all original labels and IDs were retained as requested. Hobbies/family/declaration were not silently added as extra modules. Original Overview fields remain editable from the Personal Summary page.

Each recruiter account currently owns one company. Multi-member organizations, delegated recruiter assignments, photo/document uploads, Google OAuth, AI services and a downloadable DOCX renderer are not implemented. Avatars use initials; resume PDF is provided through browser print. Candidate search is capped at 500 opted-in records per query before pagination; replace with indexed search before operating at larger scale. Outbound SMTP credentials, real deliverability, production migration, hosting, DNS, TLS and operational policies remain operator setup work.
