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

CI uses the job's own `GITHUB_TOKEN` with `packages: read`; the package's "Manage Actions access" setting grants this repository read access. No token is stored in the repo.

```sh
pnpm install
cp src/customer/.env.example src/customer/.env.local   # CUSTOMER_API_ORIGIN
cp src/admin/.env.example src/admin/.env.local         # ADMIN_API_ORIGIN
pnpm dev        # all apps; run the Go APIs from patchpilot-BE first
pnpm run ci     # lint, typecheck, test, build (what CI runs; `pnpm ci` is a clean install)
```

If pnpm prints `Failed to switch pnpm to v12.30.1 ... ENOEXEC`, an older pnpm (10.x) downloaded 12.30.1 without running its install step, so the cached copy has no native binary. Repair it once with `node ~/Library/pnpm/.tools/pnpm/12.30.1/node_modules/pnpm/install.js` (macOS path), or install pnpm 12 globally (`npm i -g pnpm@12.30.1`).


Each app proxies `/api/*` to its own Go API, so the browser only ever talks to the app's origin. Production builds refuse a non-https API origin unless it is localhost.

## Container images

`Dockerfile` builds one distroless, non-root image per app (`APP=customer|admin|web`). The private RPC package is read through a BuildKit secret, never a build argument or layer. The images are normally built by patchpilot-BE's single-unit stack (`make deploy-up`, ADR-0011, `docs/ops/deploy.md` there), which runs each dashboard beside its API and proxies `/api` to loopback.
