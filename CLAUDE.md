# Claude Code: repository instructions for patchpilot-FE

This repository holds only the PatchPilot web frontends. The backend, the implementation plan, the ADRs, the security docs and the milestone tracker live in `patchpilot-BE` (local checkout `../patchpilot`). Read `../patchpilot/CLAUDE.md`, `../patchpilot/IMPLEMENTATION_PLAN.md`, `../patchpilot/docs/PROGRESS.md`, ADR-0009 and ADR-0010 before changing anything here. Those rules apply here too; the points below add frontend specifics.

## Non-negotiable

- Frontend only. No Go, no backend logic, no database drivers, no direct database or storage access. The dashboards reach the backend only through Connect RPC, using `@patchpilot/api` on top of the `@sohantalukder/patchpilot-rpc` package published from patchpilot-BE. RPC contracts change in the backend only; here you bump the package version.
- Layout: a pnpm + Turborepo workspace where every package lives directly under `src/` (`src/customer`, `src/admin`, `src/web`, `src/api`, `src/ui`, `src/config`). No `packages/` folder and no nested `src/` inside a package.
- Independent Next.js apps (customer dashboard, staff dashboard, public site), each with its own `package.json`, environment variables and build. Browsers call their own origin; each app proxies `/api/*` to its own Go API. No broad CORS.
- Role boundaries: the customer app never imports `@patchpilot/api/admin`, the admin app never imports `@patchpilot/api/customer`, the public site never imports `@patchpilot/api`. These are ESLint errors from `@patchpilot/config/eslint`; never disable them.
- No secrets in client code or `NEXT_PUBLIC_*`, and no tokens in the repo (`.npmrc` holds only the registry scope). No tokens in localStorage or URLs; sessions are host-only cookies set by the Go API.
- Authorization is enforced by the API. Hidden or disabled UI is a convenience only.
- Real API data only: proper loading, empty, error and permission states; no mocked success outside tests.
- Split code and tests by responsibility: one concern per file, a test file per component or module.
- No Expo dependency or protocol.

## Workflow

Same as the backend `CLAUDE.md`: inspect first, one small vertical slice, run `pnpm run ci` (lint, typecheck, test, build; plain `pnpm ci` is pnpm's own clean install), record results in `../patchpilot/docs/PROGRESS.md`, stop at milestone boundaries for review.

Git: personal account only (`git@github.com-personal:sohantalukder/patchpilot-FE.git`), commit identity `sohantalukder <mdtalukder.sohan@gmail.com>`, small focused commits, no co-author trailer.
