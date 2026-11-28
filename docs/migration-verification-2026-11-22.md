# Migration and application verification — 22 November 2026

## Completed

The migration was applied successfully to **employee_profile** through **profiler_migrator@localhost**. All 14 new platform tables exist alongside the two legacy tables; all 16 tables use InnoDB, and 16 foreign-key constraints are present. A second migration run succeeded, confirming idempotent execution.

The migration took a local snapshot before each run. Both legacy table definitions and every legacy record matched immediately after DDL. After API and browser tests, legacy record checksums still matched: **1 profile and 2 profile_sections records**. All 14 platform tables had zero leftover test records. No other database was created or modified.

## Configuration correction

The supplied credentials were saved in repository-root `server.env`, not `server/.env`. The shared configuration loader now loads process environment first, then server/.env, then fills missing values from server.env. It does not overwrite existing runtime settings or copy/print credentials. The Node entry point now uses the same loader as migration scripts. server.env is excluded from Git and Docker build context; the Dockerfile includes the shared configuration loader without including secrets.

The dedicated migration connection and database target were verified before schema execution. The runtime account remains restricted and has no CREATE/ALTER/DROP privileges. Migration never falls back to runtime credentials.

## Automated verification

- `npm run check`: all server and operational scripts pass syntax checks.
- `npm run build`: React/MUI production build passes. Harmless Zod dependency annotation warnings remain.
- `$env:VERIFY_EXISTING_DB='employee_profile'; npm test`: **36 passed, 0 failed**. Covers migration safety, form behavior, authentication, verification/reset tokens, administrator MFA, onboarding, every canonical module, company verification, recruiter isolation, candidate consent/privacy, applications, pipeline/interviews/offers, exports, notifications and requested deletion.
- With the same environment flag, `npm run test:e2e`: **11 passed, 0 failed** (16.4 seconds). Actual built frontend, Express and employee_profile were used. Coverage includes employee/recruiter login, profile edits and reloads, draft onboarding, complete employee guided onboarding, recruiter company submission and pending status, job creation, mobile drawer, signup validation, and layouts at 375/768/1024/1440/1920 pixels.
- `npm run verify`: normal running backend passes frontend/SPA, health, role authentication boundaries and retired shared-profile API checks.
- Vite proxy at localhost:5173 returns 200 for health and anonymous session requests through the running backend.

## Test data protection

The new `tests/rollback-database.mjs` uses only employee_profile through the runtime connection and refuses to run if any new platform table already contains account data. All functional fixtures live inside one outer transaction. Application transactions use nested savepoints during verification; commits release savepoints rather than committing the outer transaction. At teardown the outer transaction is rolled back and every row of all 16 tables is compared with its pre-test snapshot. No SMTP worker runs in the test fixtures, and no real email is sent.

The browser fixture uses this same opt-in transaction mode and rolls back when its test server shuts down. Existing fixture databases were not touched. The normal test mode still requires isolated fixture databases; do not run that mode when the restriction against other database changes applies.

MySQL AUTO_INCREMENT allocations can advance despite rolled-back inserts, so gaps in future generated IDs are expected. Existing row values are unchanged. These tests verify application SQL and reload behavior within the enclosing transaction; they are not a substitute for hosting durability/crash-recovery tests.

## Running locally

The regular Node backend was started successfully and remains available at http://localhost:4000, serving the built frontend and API. The existing Vite frontend is available at http://localhost:5173 with its API proxy working. No test users or administrator accounts were left behind. Create your own employee/recruiter account through signup; provision the administrator using the documented command.

## Remaining work

Hosting/domain, authenticated SMTP deliverability, trusted TLS, Docker runtime validation, production operational/legal details and administrator provisioning still need completion. Photo/document uploads, multi-member recruiter teams, delegated assignments and optional OAuth/AI integrations remain unimplemented as previously documented. No public deployment or complete production-readiness claim is made.

## Files changed in this follow-up

`scripts/config.mjs`, `server/src/index.js`, `Dockerfile`, `.gitignore`, `.dockerignore`, `tests/database.mjs`, `tests/platform.test.js`, `tests/rollback-database.mjs`, `tests/preview-server.mjs`, `tests/browser/platform.spec.js`, README/deployment/report documentation. The prepared migration SQL and canonical server/src/sections.js were not modified in this follow-up.

## Repeat verification after an employee registered

The saved server.env credentials were reused without re-entry. profiler_migrator@localhost connected to employee_profile, and the guarded additive migration reran successfully. Before/after migration snapshots matched for both legacy definitions and all **2 profiles and 2 profile_sections records** now present. The additional profile and real employee account were already present before this rerun.

The original empty-fixture suite refused to run on account data (1 blocked suite, 26 skipped tests); this was the safety guard, not an API failure. A new `tests/current-db.test.js` suite uses unique temporary accounts, scopes writes to its fixture IDs, and compares all original rows after transaction rollback. Browser verification also supports existing accounts and rejects fixture email collisions before seeding. The default empty-database safety rule is retained for the older suite.

Fresh targeted results: **20 tests passed** (account-safe API flows, migration safety and forms), **11 browser tests passed**, production build passed, syntax checks passed, and live API smoke verification passed. Both existing profiles and section records still match the latest pre-migration snapshot; the real user remains, and no fixture accounts remain. No other database was modified. MySQL auto-increment sequences may advance during rolled-back inserts.

Use **`npm run test:current-db`** to repeat the account-safe API checks, production build and browser workflows. Tests cover signup/verification/login, onboarding draft/completion, all 20 module saves/reloads, CSRF/privacy, recruiter onboarding/approval gate, job/pipeline creation, consent withdrawal and logout; browser checks include both onboarding UIs, profile reloads and responsive layouts. Previous full-suite results remain historical; they were not misreported as fresh runs against the populated database.

Remaining hosting, SMTP/TLS, container verification and unfinished optional capabilities listed above are unchanged. No credentials were printed or rewritten.

## Duplicate development server startup fix

The EADDRINUSE error came from a second API instance trying to bind port 4000 while the earlier standalone backend was still listening. The old listener was stopped and the user's existing Node watcher restarted after the code change. Both port 4000 and the Vite 5173 API proxy returned healthy database responses afterward.

The mail worker now starts only after the HTTP listener binds successfully. A failed bind no longer starts the worker or races it against a closed database pool. A new occupied-port regression test passed, asserting exit status 1, an actionable EADDRINUSE message, and no email-worker error. Syntax checks also passed. This regression test is included in test:current-db. Run one API instance through npm run dev; do not also run npm start/start:server on the same port.
