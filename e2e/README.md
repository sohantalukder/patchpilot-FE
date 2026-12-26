# P9 gate suite (Playwright)

End-to-end checks across the customer console (:3000) and the staff console (:3001) against the local stack. It lives outside the pnpm workspace and the turbo pipeline because it needs the whole backend running, and installs on its own with npm.

## Before you run it

From `patchpilot-BE`: `make dev`, `make migrate`, then `make run-customer`, `make run-admin`, `make run-delivery` and `make run-worker`, each in its own terminal. From this repo: `pnpm dev` for both consoles. `go` must be on the PATH, because setup builds the CLI from `../../patchpilot-BE` (set `PATCHPILOT_BE_DIR` if the backend is checked out somewhere else). `dev-staff` must already be a staff admin locally (`docs/ops/staff-bootstrap.sql`).

## Run

```sh
pnpm e2e:install   # once: npm install in e2e/ (Playwright 1.66.1, matching the cached browsers)
pnpm e2e           # Chromium gate run, plus the sign-in flows in WebKit
pnpm e2e:shots     # light-theme screenshots of every P9 page, the P10 Data pages and the Store page at 1440 and 390 px into e2e/.state/shots
```

Playwright flags go straight after the script name, for example `pnpm e2e --project=chromium -g consent`. `SHOTS_DIR` changes where screenshots go.

## What setup does

`global-setup.ts` refuses to start unless every address is on this machine. Then it:

- creates the Keycloak users through the local admin API if they are missing: `e2e-member` (customer) and `e2e-support`, `e2e-security` and `e2e-norole` (staff, with the realm's seeded one-time-code secret);
- signs each person in once and saves the session under `.state/`; a saved session that still works is reused, because sign-in is limited to 10 requests a minute per address and a staff code can't be spent twice in one 30-second step;
- has `dev-staff` grant each staff person exactly their role through `admin.v1.Staff` (audited like any grant);
- creates two organizations named `Gate <stamp>`, invites `e2e-member` into the first as a developer, registers an app, and ships one update to staging at 10% with the real CLI and a throwaway key set, so there is an active deployment to hold.

Every run leaves new organizations, a ticket, a webhook endpoint and audit rows in the local database. Keycloak drops the e2e users when it restarts; the next run creates them again. All passwords are local-dev-only placeholders.

## What it checks

| File | Flow |
|---|---|
| `01-customer-access` | A non-member gets "not found" on another organization's pages and from the API; a developer sees no owner settings or Activity and the API refuses owner-only calls; any member reads signing keys without key material; an owner downloads the export, and a second one within 5 minutes is refused. |
| `02-customer-bundle` | The customer console's served JavaScript has no admin RPC services (as text or inside the base64 protobuf descriptors), no staff-only methods and no staff routes. |
| `03-staff-refusals` | A staff account with no role is refused on Logs, Crashes, Tickets, Incidents, Jobs, Audit and Support, on screen and with `permission_denied` from the API; support can't read logs or hold deployments; a customer session is not a staff session. |
| `04-support-consent-audit` | A member opens a ticket with a log file; support replies and asks for access from the ticket; the owner allows it inline; support sees the organization; the owner revokes and support loses it on reload; security holds the deployment and the customer sees the reason; the staff audit log and the customer's Activity show each step; security releases the hold. |
| `05-debug-logs` | Security finds a customer request by its request ID in Logs, and the stored request has no session cookie, API token or webhook secret. |
| `06-webhooks` | A private address is refused; a public endpoint shows its `ppwh_` secret once and never again. |
| `07-data` | An owner creates a schema (a default outside its limits is caught first), edits flag rules with a split that must add up to 100% and checks the on-page preview, uploads a JSON resource until it is Ready, and drafts a revision that waits for the CLI's signature; the real CLI then signs it and deploys it, and Deployments labels it Data with its revision and schema; a QA member sees the Data page read-only and the API refuses their write. |
| `08-framework` | An owner registers a Flutter app, gets the Data steps and the Flutter SDK guide, and its branch of the apps tree has Overview, Deployments, Data and Signing keys but no Updates, Releases or Runtimes; the Releases URL explains that code updates are React Native only and links to Data. |
| `09-store` | An owner opens a Flutter app's Store tab from the apps tree and gets the CLI-only state: both store connections, the store commands for Android and iOS and the production approval switch. Saving a throwaway Play service account key shows its email and status (the worker checks it against Google) and never the key, before or after a reload. |
| `sign-in` | Customer and staff (password and one-time code) sign-in from each console's own button, in Chromium and WebKit. |
