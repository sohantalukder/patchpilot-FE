# patchpilot-FE

Web frontends for PatchPilot (working name): the customer dashboard, the staff admin dashboard and the public site. Not production ready. The Go backend and all architecture and security docs are in [patchpilot-BE](https://github.com/sohantalukder/patchpilot-BE); this repository talks to it only through its REST APIs (ADR-0009 in that repo).

## Layout

| Path | Contents |
|---|---|
| `contracts/` | OpenAPI contracts copied from patchpilot-BE; `SOURCE` records the exact backend commit |
| `packages/api-client` | one typed REST client (openapi-fetch) shared by every app, with an entry point per role: `@patchpilot/api-client/customer` and `@patchpilot/api-client/admin`. Customer and public apps must never import the admin entry point |
| `scripts/sync-contracts.sh` | refreshes `contracts/` from a backend checkout |
| `apps/` | Next.js apps (P1 slice 3, not built yet) |

## Commands

Requires Node 26.

```sh
make node-deps        # install from lockfiles
make typecheck        # typecheck all packages
make sync-contracts   # copy contracts from ../patchpilot at origin/main, regenerate clients
make ci               # what CI runs
```

`make sync-contracts BACKEND=/path/to/patchpilot-BE REF=<commit>` pins a different checkout or commit. The script refuses commits that are not pushed to patchpilot-BE.
