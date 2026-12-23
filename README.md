# patchpilot-FE

Web frontends for PatchPilot (working name). Not production ready. The Go backend, the implementation plan and all architecture and security docs are in [patchpilot-BE](https://github.com/sohantalukder/patchpilot-BE). The dashboards talk to it over Connect RPC using the `@sohantalukder/patchpilot-rpc` package published from that repo (ADR-0010).

## Layout

A pnpm workspace run by Turborepo. Every package lives directly under `src/`:

| Path | Package | What it is |
|---|---|---|
| `src/customer` | `@patchpilot/customer` | Customer dashboard (Next.js), port 3000 |
| `src/admin` | `@patchpilot/admin` | Staff dashboard (Next.js), port 3001, private ingress only |
| `src/web` | `@patchpilot/web` | Public site (Next.js), port 3002, no API access |
| `src/api` | `@patchpilot/api` | RPC clients, one entry point per role: `/customer`, `/admin` |
| `src/ui` | `@patchpilot/ui` | Design tokens, console shell, API status components |
| `src/config` | `@patchpilot/config` | Shared tsconfig, ESLint presets (role import rules) and Next.js config (headers, `/api` proxy) |

Role boundaries are lint errors: the customer app can't import `@patchpilot/api/admin`, the admin app can't import `@patchpilot/api/customer`, and the public site can't import `@patchpilot/api` at all.

## Setup

Requires Node 26 and pnpm (the version in `package.json` `packageManager`).

The RPC package is private on GitHub Packages. Create a GitHub token with only `read:packages` and add it to your user `~/.npmrc` (never to this repo):

```
//npm.pkg.github.com/:_authToken=<token>
```

CI reads the same kind of token from the `NPM_TOKEN` repository secret.

```sh
pnpm install
cp src/customer/.env.example src/customer/.env.local   # CUSTOMER_API_ORIGIN
cp src/admin/.env.example src/admin/.env.local         # ADMIN_API_ORIGIN
pnpm dev        # all apps; run the Go APIs from patchpilot-BE first
pnpm ci         # lint, typecheck, test, build (what CI runs)
```

Each app proxies `/api/*` to its own Go API, so the browser only ever talks to the app's origin. Production builds refuse a non-https API origin unless it is localhost.
