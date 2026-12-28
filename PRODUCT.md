# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small mobile teams shipping bare React Native apps, where the same people write code, ship updates and approve rollouts (confirmed: "both equally"). A typical day: an engineer uploads and signs an update from the CLI, then opens the customer console to deploy it to a channel, step the rollout percentage, pause or withdraw it, and approve a teammate's deployment. Leads use the same console for members, invitations and API tokens.

Two more audiences, each on its own app:
- PatchPilot staff, on the private admin console: support, operations, plans and audit. Never mistaken for the customer app.
- Prospective customers, on the public site: evaluating whether to trust PatchPilot with over-the-air updates to apps in the stores.

## Product Purpose

PatchPilot is a developer-first, multi-tenant SaaS for signed over-the-air updates and release management, starting with bare React Native (Android and iOS). Customers ship a signed Hermes bundle and changed assets to compatible installed builds, roll it out by channel and percentage, and can pause, withdraw or roll back. Success: a team ships a fix to production users safely, sees exactly where each rollout stands, and never wonders whether an update was tampered with.

## Positioning

Two independent authorization layers: content is signed with a key that never leaves the customer's machine, and each rollout step is signed with a separate customer-held deployment key. The server cannot publish an update on its own. No Expo dependency or protocol.

## Operating Context

- CLI first for anything that touches keys: `patchpilot update create`, `patchpilot deploy sign`. The console prepares, reviews, approves and monitors; it never holds signing keys.
- Organizations contain apps; apps have channels, releases, runtimes (compatibility fingerprints), updates and deployments.
- Approvals need a different person, the right role, and a sign-in within the last 10 minutes (step-up).
- Sessions are host-only cookies; every action goes through the Go API, which enforces authorization.

## Capabilities and Constraints

- Built today (customer): organizations, members and invitations, API tokens with scopes, apps with a register wizard, channels, release history, runtimes, updates list and detail, deploy to channel, deployment detail with rollout steps, pause/resume, approve/reject.
- Built today (admin): staff sign-in, staff roles and role management.
- Built today (public site): the landing page, a comparison section (/compare, named competitors, no prices, dated sources), and the docs (get started, quickstart, concepts, FAQ, CLI and API reference, SDKs, guides, troubleshooting, migration, store rules, billing, changelog, support, disclosure). Sign in and Sign up link to the console when NEXT_PUBLIC_CONSOLE_URL is set at build time.
- Built since the first redesign (customer): analytics and insights, installations and failed devices, remote config and flags, webhooks and email alerts, billing, store releases. Show real data or an honest empty state.
- Three independent Next.js 16 apps (customer, admin, web) sharing `@patchpilot/ui`; Tailwind 4. The redesign uses shadcn/ui as the component base (user requirement).
- Dark and light themes, keyboard navigation, searchable tables, consistent status badges, visible organization and role (plan section 7).

## Brand Commitments

- Name: PatchPilot. No logo asset exists yet.
- Component system: shadcn/ui (binding, from the user).
- Staff console carries a persistent "staff only" marker.
- Never claim store-review bypass, "unhackable", "production-ready", compliance or certification.

## Evidence on Hand

No customers, testimonials, benchmarks, pricing or metrics exist. Future work must not invent them. Real material: the security model (ADR-0005, ADR-0014), the update protocol spec, and the supported-platform matrix in `../patchpilot-BE/IMPLEMENTATION_PLAN.md` section 1.

## Product Principles

1. State is the product: every update and rollout shows exactly where it stands and what happens next.
2. Keys stay with the customer; the UI says so plainly and routes signing to the CLI.
3. High-risk actions show what changes, who approves, and why, before they happen.
4. Real data or an honest empty state, never filler.

## Accessibility & Inclusion

WCAG 2.2 AA: 4.5:1 text contrast in both themes, visible focus, targets at least 24px (primary controls 36px), reduced motion respected, full keyboard operation.
