# SyncCommit Profiler

React + MUI + Vite, Express and MySQL professional profiles and recruiter workflow platform. Built in the existing repository; all 20 original section IDs and fields remain in `server/src/sections.js`.

## Local startup

Use Node 22.12+ (Node 22 LTS recommended) and MySQL 8.0+. Copy `server/.env.example` to `server/.env` only if you do not already have one. Configure database credentials. Never replace existing database credentials with sample passwords.

```sh
npm ci
npm run db:setup
npm run db:migrate
npm run dev
```

Frontend: http://localhost:5173. API: http://localhost:4000/api/health.

`db:setup` creates missing baseline tables and can provision a restricted application account when separate administrator credentials are configured. `db:migrate` applies the additive platform tables and needs CREATE permission; use DB_MIGRATION_USER/DB_MIGRATION_PASSWORD rather than granting DDL privileges to the runtime account.

Sign up as an employee or recruiter. In development, verification and password reset links are captured in the API console when SMTP is not configured. Production requires authenticated SMTP and HTTPS. Employee accounts complete four onboarding steps. Recruiters submit company details for administrator approval before candidate access.

```sh
npm run build
npm start
```

The built frontend and API then share http://localhost:4000. Set APP_URL and CLIENT_ORIGIN accordingly. `npm start` does not build or alter the database.

## Administration and existing records

Create a privileged account using `npm run admin:create`, feeding JSON `{ "email": "...", "name": "...", "password": "..." }` through stdin. The tool prints a one-time TOTP setup secret; enroll it in an authenticator. Admin login requires the current six-digit code. Public signup never creates administrators.

Existing shared records remain unassigned, private and unmodified. After creating and verifying the correct employee account, use `node scripts/link-legacy-profile.mjs`, feeding `{ "email": "...", "slug": "my-profile" }` through stdin to explicitly link the old profile. This skips onboarding for that established profile. Original section content remains intact; a newly created empty profile is retained rather than deleted.

## Validation

```sh
npm run check
npm test
npm run build
npm run test:e2e
npm run verify
```

API/browser tests require an isolated MySQL instance on 127.0.0.1:33316 (override TEST_DB_PORT, TEST_DB_USER, TEST_DB_PASSWORD). They create only `synccommit_test` and `synccommit_test_browser`, never the configured application database. See deployment documentation for the test setup. Browser tests use installed Chromium when available, otherwise install Playwright Chromium with `npx playwright install chromium`.

See [deployment instructions](docs/DEPLOYMENT.md), [implementation plan](docs/implementation-plan.md) and [verification report](docs/implementation-report.md). Hosting has not been provisioned or published; the final domain will be configured when supplied.

## Verified local database ? 22 November 2026

Migration is applied to employee_profile and existing records are preserved. Node loads server/.env, then fills missing variables from the supplied root server.env. Both are private local configuration files. Current verification passed 36 API/form/migration tests plus 11 browser tests. To verify only the existing database without touching fixture databases, use `$env:VERIFY_EXISTING_DB='employee_profile'` in PowerShell before running tests; this requires empty platform tables and wraps all test data in a final rollback. See [current verification report](docs/migration-verification-2026-11-22.md) for safeguards and limitations.

## Verification after real accounts exist

Run `npm run test:current-db` for account-safe checks confined to employee_profile. It runs 20 targeted API/form/migration checks, builds the frontend, then runs 11 browser checks. Temporary fixtures are enclosed in a transaction and rolled back; every table's original rows are compared afterward. Browser fixture-name collisions cause a safe refusal. The older full fixture suite still requires empty platform tables or its isolated test databases; do not remove its safety guard or truncate real accounts to run it.

## Employee editing and profile access

Employees can edit all 20 of their own profile modules. Overview (Personal Summary) includes Profile access: grant view access by email, copy the profile-specific `/shared-profile/<slug>` link, and revoke access at any time. Recipients must sign in with a verified account matching a granted email. Sharing does not grant editing rights; salary remains excluded; all 20 modules, including Profile Details and Contact & Links, are visible. Recruiter discovery remains a separate opt-in setting. `/employee/personal-summary` always opens the current employee's own workspace. Localhost links work only on the same computer; remote sharing requires a reachable deployment.

Run `npm run db:migrate` when updating an existing installation to add the `profile_access` table. No existing profiles are changed.

Overview also offers Profile visibility: Public permits anonymous, read-only access through the same profile link; Restricted requires a verified email grant. Profiles remain restricted until the owner explicitly changes this setting. Changing back to Restricted preserves email grants. Publishing includes all 20 modules and their contact fields; salary is excluded. This setting does not deploy the application: localhost remains local to the computer running it.

Shared profiles use a left-hand module menu with all 20 modules. Module links use `/shared-profile/<slug>/<module-key>` (the base link opens Overview) and can be copied from the browser address bar. Small screens use a left-side navigation drawer. Profile Details and Contact & Links display the profile fields entered by the owner. All module links enforce the same public/restricted profile permission.

## Technology icons and shared Overview

Technical Skills and the Personal Summary technology picker search the locally hosted Devicon v2.17.0 catalog (578 technology icons plus existing custom suggestions). The same icon component renders dropdown options, selected chips, and all saved technologies on the shared Overview. Custom entries remain supported. Source/license details are in `client/public/vendor/devicon/`.

Profile Details supports a PNG/JPEG/WebP photo upload up to 220 KB. Save the module to publish the photo under the profile's existing sharing permission. Profiles without a photo use an initial. The Overview shows saved experience, domains, qualification, technologies and bio in the supplied reference layout; desired role prefers Career Objective or Job Preferences before falling back to current role.

## Business pages and combined accounts

Use My Business Page in the employee or recruiter workspace to enter Company, Recruiter, Vendor, or Company + Employee details. Add the business purpose (hiring, vendors, or both), company information, public contact details, services, domains and technology chips. Company + Employee provisions a separate personal profile under the same login when needed; workspace links respect each profile's onboarding and the organization's existing approval requirement.

Business owners can create jobs and paid vendor project requirements with role, salary/project budget (include currency and pay period), location, technologies, employment/contract type, work arrangement, experience, headcount, description, deliverables and application contact/URL. Openings support draft, published and archived states. Monetary fields describe the opportunity; no payment checkout is provided.

Select Public and Save & submit business. Once the administrator approves the organization, `/business/<organization-id>` shows its published openings; `/businesses` and Employee Business Opportunities provide searchable discovery. Owner preview includes drafts and requires the owner session. Private/unapproved pages and draft/archived openings are excluded from public discovery. Editing an approved business profile requires another review; Unpublish removes public access immediately. Published business contact information and salary budgets are visible to visitors.

The additive migration adds `business_profiles` and `business_job_details` without altering existing profile records. Run `npm run db:migrate` when installing this update in another environment.

All shared profile module views use the Overview's rounded gradient panel and pastel label/value rows. Repeating work, education, projects, skills and other records use matching entry cards. Technical entries show the same technology logos as the employee inputs. Longer descriptions use independent two-line previews with an eye button. Public views remain read-only and retain the existing profile access rules.

## Styled resume PDF downloads

Download Resume returns a PDF attachment directly, without opening a browser print dialog. The server renders the same Overview and populated shared-module components, fully expands descriptions, preserves logo icons, colors and cards, and paginates across A4 landscape pages. Shared downloads enforce the same public/restricted/email-grant rules on every request and exclude private salary fields. Employee Settings also offers Download Resume PDF.

The backend runtime requires Playwright and a Chromium browser. On a fresh server run `npx playwright install --with-deps chromium`, or configure `PDF_CHROMIUM_PATH` with a compatible installed browser path. Windows uses the existing local Chromium/Chrome/Edge installation when found. Build the client with `npm run build` before starting the API so the internal PDF renderer can use the compiled UI. PDF rendering blocks external network requests, does not forward user cookies, and allows at most two simultaneous renders per API process.
