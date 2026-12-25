---
version: 1
slug: "app-layout-tsx"
primary_target: "app/layout.tsx"
related_targets: []
---

# Surface brief: PatchPilot consoles (customer, admin) and public site

Scope: customer console (Operate), staff admin console (Operate), public site (Persuade, gets its own pass inside this world). Audience: small React Native teams who code, ship and approve. Job: deploy signed updates, step and watch rollouts, approve, manage members and tokens. Constraints: shadcn/ui base, sidebar shell, real API data only, keys stay in the CLI, WCAG 2.2 AA, light and dark.

## Direction contract

THESIS: Every update and rollout reads like a numbered standard: a status header block, a supersedes chain, numbered sections. Refuses the grey shadcn dashboard of stat cards over a table.

OWN-WORLD: Cool paper ground (#f5f7fa light, #0e131c dark), ink text, an ink-blue sidebar (#1b2c4f) that stays ink-blue in both themes. Public Sans for UI, JetBrains Mono only for identifiers, hashes, sizes, timestamps and the header block. Status colours as document states: blue Signed/Proposed, green Live, amber Superseded/Awaiting, grey Withdrawn, red only for errors and destructive actions. Hairline borders, 6px radius, no card shadows.

STORY: The visitor sees which org and app they are in, what is live on each channel and at what percentage, what is waiting for them, and acts: deploy, pause, approve, or copy the CLI command when signing is needed.

FIRST VIEWPORT: Ink-blue sidebar (org switcher at top, org nav, then the current app's nav). Top bar with breadcrumbs. Detail pages open on the two-column mono header block (org/app/platform left; current release/supersedes/status right), then the page title and one sentence, then numbered sections with a sticky contents rail on wide screens. Primary action sits in the section heading it belongs to.

FORM: Standards Document, candidate 6 of 7 on the ordered list, seed:9bc9b1657d3a4f44. Raises: 36px dense table rows and hairline modules (from High-density Mosaic); tabular numerals aligned per column (from Datamatics); one 8px grid for header, sidebar and tables (from Grid Specimen); rollout steps drawn at one fixed scale (from Botanical Folio).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
