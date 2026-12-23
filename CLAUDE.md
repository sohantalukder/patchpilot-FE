# Claude Code: repository instructions for patchpilot-FE

This repository holds only the PatchPilot web frontends. The backend, the implementation plan, the ADRs, the security docs and the milestone tracker live in `patchpilot-BE` (local checkout `../patchpilot`). Read `../patchpilot/CLAUDE.md`, `../patchpilot/IMPLEMENTATION_PLAN.md`, `../patchpilot/docs/PROGRESS.md` and ADR-0009 before changing anything here. Those rules apply here too; the points below add frontend specifics.

## Non-negotiable

- Frontend only. No Go, no backend logic, no database drivers, no direct database or storage access. Every data access goes through the Go REST APIs using the generated clients in `packages/`.
- `contracts/*.yaml` are copies from patchpilot-BE. Never edit them here. Change the contract in the backend, push it, then run `make sync-contracts` and commit the copy, `contracts/SOURCE` and the regenerated clients together.
- Independent Next.js apps (customer dashboard, staff admin dashboard, public site), each with its own `package.json`, lockfile, environment schema and build. Browsers call their own origin; each app proxies `/api/*` to its Go API. No broad CORS.
- The customer and public apps must never import the admin app or `@patchpilot/api-client/admin` (the shared client package has one entry point per role). Admin code must never ship in a customer or public bundle.
- No secrets in client code or `NEXT_PUBLIC_*`. No tokens in localStorage or URLs; sessions are host-only cookies set by the Go API.
- Authorization is enforced by the API. Hidden or disabled UI is a convenience only.
- Real API data only: proper loading, empty, error and permission states; no mocked success outside isolated demo or storybook code.
- No Expo dependency or protocol.

## Workflow

Same as the backend `CLAUDE.md`: inspect first, one small vertical slice, run the checks (`make ci` plus each app's lint, test and build), record results in `../patchpilot/docs/PROGRESS.md`, stop at milestone boundaries for review.

Git: personal account only (`git@github.com-personal:sohantalukder/patchpilot-FE.git`), commit identity `sohantalukder <mdtalukder.sohan@gmail.com>`, small focused commits, no co-author trailer.
