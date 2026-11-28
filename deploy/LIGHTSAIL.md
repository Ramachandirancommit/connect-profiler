# Connect on Lightsail

## Email update — 2026-11-26

Connect now uses Amazon SES in Mumbai (`email-smtp.ap-south-1.amazonaws.com:587`, STARTTLS), with sender `noreply@synccommit.com`. SMTP credentials are stored only in the protected production environment. SES TLS and authentication passed; production-access approval was still pending when configured. Mailcow network settings below describe the previous deployment; Connect no longer uses Mailcow for outbound application email. A protected `.env.production.before-ses-*` backup remains on the server. SMTP authentication alone does not establish inbox delivery or production access.

Deployed at https://connect.synccommit.com in `/home/ubuntu/synccommit-connect`.
Existing Caddy container: `synccommit-erp-https-1`.
Existing ERP and email routes remain in `/home/ubuntu/synccommit-erp/deploy/Caddyfile`.
The original configuration has a `Caddyfile.before-connect-*` backup beside it.

Run these commands on the server:

```sh
cd /home/ubuntu/synccommit-connect
sudo docker compose --env-file .env.production -p synccommit-connect -f compose.lightsail.yml ps
sudo docker compose --env-file .env.production -p synccommit-connect -f compose.lightsail.yml logs --tail 100 app
```

After uploading reviewed source changes:

```sh
sudo docker compose --env-file .env.production -p synccommit-connect -f compose.lightsail.yml build app
sudo docker compose --env-file .env.production -p synccommit-connect -f compose.lightsail.yml up -d --no-build app
```

Do not remove the `synccommit-connect_production_mysql` volume. Production data is separate from the local development database; later local edits do not synchronize automatically.

The application has no published host ports. Caddy reaches `connect-app:4000` on the existing `synccommit-email-proxy` network. The database uses the unique `connect-db` alias on the private default network. The app also joins the existing Mailcow network for SMTP submission to Postfix's address `172.22.1.253:587`. TLS verifies `mail.synccommit.com` using `SMTP_TLS_SERVERNAME`. Update this address if the Mailcow network changes. SMTP credentials and generated database credentials are in the server's mode-600 `.env.production`; never commit or print that file.

Initial migration copied existing users and profile/business data from the local database. Sessions, auth tokens and queued emails were excluded; users sign in again with their existing passwords. The import helper refuses to import into a database that already contains users.

Verified after deployment: HTTPS health with database connectivity, login HTML, shared profile API, real shared resume PDF download, Chromium PDF generation, SMTP STARTTLS and authentication. SMTP verification did not send an email; verify delivery with an application signup or password reset.
