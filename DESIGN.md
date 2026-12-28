---
name: PatchPilot
description: Signed over-the-air updates for bare React Native, set like a numbered standard.
colors:
  ink-blue: "#1b2c4f"
  ink-blue-night: "#16284a"
  ink-blue-raised: "#2a4170"
  ink-blue-rule: "#2d4373"
  sidebar-text: "#dfe6f3"
  sidebar-muted: "#a3b3d3"
  burnt-umber: "#3a2410"
  burnt-umber-night: "#2a1a0b"
  burnt-umber-raised: "#573719"
  staff-amber: "#9a4a06"
  staff-amber-night: "#fbbf24"
  cool-paper: "#f5f7fa"
  sheet: "#ffffff"
  ink: "#121722"
  graphite: "#4f5a6e"
  mist: "#eaeef4"
  hover-wash: "#e4eaf5"
  hairline: "#d5dbe5"
  field-rule: "#c3ccd9"
  focus-blue: "#2f5bd3"
  night-ground: "#0e131c"
  night-sheet: "#151c28"
  night-ink: "#e4e9f2"
  night-graphite: "#a3aec2"
  night-hairline: "#2a3446"
  night-primary: "#dbe4f7"
  signed-blue: "#2a52c2"
  signed-blue-soft: "#e5ecfb"
  live-green: "#1d6f46"
  live-green-soft: "#e1f2e8"
  awaiting-amber: "#8a5300"
  awaiting-amber-soft: "#fbefdc"
  withdrawn-grey: "#525c6e"
  withdrawn-grey-soft: "#eaedf1"
  error-red: "#c42b1c"
  error-red-soft: "#fbe6e3"
  night-error-red: "#f2726a"
typography:
  display:
    fontFamily: "Space Grotesk, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Space Grotesk, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Space Grotesk, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "24px"
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  panel: "20px"
  lg: "32px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
    typography: "{typography.body}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.hover-wash}"
  button-danger:
    backgroundColor: "{colors.cool-paper}"
    textColor: "{colors.error-red}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-danger-hover:
    backgroundColor: "{colors.error-red-soft}"
  badge-signed:
    backgroundColor: "{colors.signed-blue-soft}"
    textColor: "{colors.signed-blue}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
    typography: "{typography.label}"
  badge-live:
    backgroundColor: "{colors.live-green-soft}"
    textColor: "{colors.live-green}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  badge-awaiting:
    backgroundColor: "{colors.awaiting-amber-soft}"
    textColor: "{colors.awaiting-amber}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  badge-withdrawn:
    backgroundColor: "{colors.withdrawn-grey-soft}"
    textColor: "{colors.withdrawn-grey}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  badge-error:
    backgroundColor: "{colors.error-red-soft}"
    textColor: "{colors.error-red}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  text-field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "40px"
  doc-header:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    padding: "16px 20px"
  sidebar:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.sidebar-text}"
  sidebar-staff:
    backgroundColor: "{colors.burnt-umber}"
    textColor: "{colors.sidebar-text}"
  staff-marker:
    backgroundColor: "{colors.staff-amber}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: PatchPilot

## Overview

**Creative North Star: "The Numbered Standard"**

Every record in PatchPilot reads like a page from a published standard. A detail page opens on a two-column mono header block that says where the record lives (organization, app, platform) and what state it is in (current release, supersedes, status). Then comes the page title with one sentence under it, then numbered sections, each with its own heading, a one-line description and the action that belongs to it. The grey dashboard of stat cards over a table is what this system replaces.

The material is paper and ink. A cool paper ground carries white sheets bounded by hairlines, with no card shadows. One ink-blue sidebar anchors the frame in both themes. Colour inside the page is spent on document state (Signed, Live, Awaiting, Withdrawn) and on errors, and almost nowhere else. Density is high but calm: 36px column headers, ruled lists, tabular numerals, a sticky numbered contents rail on wide screens.

The same world runs three apps. The customer console and the public site share the ink blue. The staff console swaps the sidebar to burnt umber and carries a "Staff only" marker so it can never be mistaken for the customer app.

**Key Characteristics:**
- Mono header block opens every detail page; numbered sections follow.
- Ink-blue sidebar in both light and dark themes; burnt umber for staff.
- Hairline borders, 6px radius, flat sheets on cool paper.
- Status colours are document states with text labels, never colour alone.
- Mono only for machine facts: identifiers, hashes, sizes, timestamps, percentages.

## Colors

A cool, low-chroma paper-and-ink palette with one deep ink blue, four document-state hues and a reserved red.

### Primary
- **Ink Blue** (#1b2c4f): The sidebar ground in light theme, the primary button fill, and the public site's hero band. It is the system's single brand colour.
- **Night Ink Blue** (#16284a): The sidebar in dark theme. The contract asked for the same #1b2c4f in both themes; in the build it sat too close to the #0e131c night ground and the sidebar edge disappeared, so the dark sidebar is one step deeper and more saturated. Raised and rule tones follow (#24396a accent, #2c4475 border in dark).
- **Raised Ink** (#2a4170) and **Ink Rule** (#2d4373): Active nav item and sidebar dividers on the light-theme sidebar. Sidebar text is #dfe6f3, secondary text #a3b3d3, the brand wordmark pure white.

### Secondary
- **Burnt Umber** (#3a2410, dark #2a1a0b): The staff console's sidebar, overriding the ink blue in the admin app only. Raised tone #573719, rules #6a4523, text #f3e6d8, focus ring #fbbf24.
- **Staff Amber** (#9a4a06, dark #fbbf24): The "Staff only" marker and the 4px top border on the staff console's main region. Nothing in the customer app uses it.

### Tertiary (document states)
Each state is text on its own soft ground.
- **Signed Blue** (#2a52c2 on #e5ecfb): Signed and Proposed. Also section numbers and the active contents-rail marker. Dark: #9ab8ff on #1b2a4a.
- **Live Green** (#1d6f46 on #e1f2e8): Live and healthy. Dark: #6fd9a4 on #133325.
- **Awaiting Amber** (#8a5300 on #fbefdc): Superseded and Awaiting approval. Dark: #f4b65a on #3a2a12.
- **Withdrawn Grey** (#525c6e on #eaedf1): Withdrawn, Draft, and neutral facts like platform tags. Dark: #a9b3c6 on #222a37.
- **Error Red** (#c42b1c on #fbe6e3): Errors and destructive actions only. Dark: #f2726a.

### Neutral
- **Cool Paper** (#f5f7fa; dark Night Ground #0e131c): The page ground.
- **Sheet** (#ffffff; dark #151c28): Cards, panels, tables, the header block, inputs.
- **Ink** (#121722; dark #e4e9f2): Body and heading text.
- **Graphite** (#4f5a6e; dark #a3aec2): Secondary text, descriptions, header-block labels, column headers.
- **Mist** (#eaeef4; dark #1d2533): Muted fills, table header bands (at 60%).
- **Hover Wash** (#e4eaf5; dark #222c3d): Hover on outline buttons and menu items.
- **Hairline** (#d5dbe5; dark #2a3446): Every border and divider.
- **Field Rule** (#c3ccd9; dark #3a4760): Input and outline-button borders, dashed empty-state border, scrollbar.
- **Focus Blue** (#2f5bd3; dark #7c9cf0): Focus ring and caret.

### Named Rules
**The Reserved Red Rule.** Red appears only for errors and destructive actions (withdraw, revoke, remove). A failing state that is not an error, such as Awaiting or Superseded, takes amber.

**The State Is Text Rule.** Every status badge carries its word. Colour confirms the state; it never carries it alone.

**The One Ink Rule.** Ink blue is the only brand colour in the customer console. It lives in the sidebar and the primary button; the page body stays paper, ink and state colours.

## Typography

**Display Font:** Space Grotesk, for headings (h1 to h6) and large display numbers (with Inter, ui-sans-serif, system-ui)
**Body Font:** Inter, for descriptions, body text, labels and buttons
**Label/Mono Font:** JetBrains Mono (with ui-monospace, SFMono-Regular), tabular numerals on

**Character:** Space Grotesk gives headings a technical, engineered edge; Inter keeps long text and dense UI calm and legible. JetBrains Mono marks every fact a machine produced, so identifiers and hashes read as exact values next to human prose.

### Hierarchy
- **Display** (700, 40px rising to 60px and 72px on the public site, line-height 1.05, -0.03em): The public site's hero headline only, capped at 19ch.
- **Headline** (700, 24px on mobile and 28px from sm, tight tracking): The page h1 in PageHeader. The public site's section h2 runs 24px to 30px.
- **Title** (700, 16px): DocSection h2. Prefixed with its number in mono 14px Signed Blue.
- **Body** (400, 14px, 24px line-height): Console prose, descriptions capped at 70ch. Public site lead paragraphs run 16px to 18px with 28px to 32px leading, capped at 52ch to 62ch.
- **Label** (600, 12px): Table and list column headers in Graphite, badges.
- **Mono** (400, 13px, 24px line-height, tabular): The header block, IDs, slugs, digests, counts, sizes, dates, rollout percentages.

### Named Rules
**The Machine Facts Rule.** JetBrains Mono is for identifiers, hashes, sizes, timestamps, percentages and the header block, nothing else. Names, descriptions and buttons stay in Inter; titles use Space Grotesk.

**The Silent Number Rule.** Section numbers are aria-hidden. The order is visual scaffolding; a screen reader hears the section title, not "one period".

## Layout

One 8px grid governs the header, sidebar and tables. The consoles use the shadcn sidebar shell: a 256px off-canvas sidebar (collapses to a sheet below md), a sticky 56px top bar with the sidebar toggle and breadcrumbs on a 95% paper backdrop blur, and a main region capped at 1152px (max-w-6xl) with 16px gutters on mobile, 32px from sm, and 32px to 40px vertical padding.

A detail page stacks: header block, page title and one sentence, then numbered sections separated by 32px to 48px. On lg screens a sticky numbered contents rail (top 80px, left hairline, 2px Signed Blue marker on the section in view) sits beside the document. Section actions sit right of the section heading and wrap under it on narrow screens.

Tables and ruled lists: 36px column-header band in Mist at 60%, 12px semibold Graphite labels, body rows about 44px with 16px side padding, rows divided by hairlines, numbers right-aligned in mono. Below md, list rows reflow into wrapped stacks and the header band hides.

The public site uses the same 1152px container with 16px/32px gutters, 64px to 96px section padding, and a 5fr/7fr two-column grid for numbered sections on lg.

## Elevation & Depth

Flat by default. Depth comes from tone: Sheet on Cool Paper, bounded by a hairline. Cards, panels, tables and the header block carry no shadow. Shadows exist only on things that float above the page.

### Shadow Vocabulary
- **Overlay** (Tailwind `shadow-md` / `shadow-lg`: `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` and `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): Dropdown menus and the mobile sidebar sheet.
- **Field** (`shadow-xs`: `0 1px 2px 0 rgb(0 0 0 / 0.05)`): Inherited by the shadcn input; barely visible.

### Named Rules
**The Hairline Not Shadow Rule.** A surface that sits in the page flow is separated by a 1px hairline and a tone change, never a shadow. If it does not float, it does not cast.

## Shapes

Gently squared. The base radius is 6px, used on buttons, inputs, panels, tables and the empty state. Badges and the staff marker take 4px. Larger steps (8px, 10px) exist in the scale but are rare. Borders are 1px hairlines everywhere; the empty state uses a dashed Field Rule border to read as "nothing here yet". The header block is square-cornered, a ruled box with a vertical divider between its columns.

## Components

### Buttons
Quiet and solid. Three roles map from the shadcn variants.
- **Shape:** 6px radius, 40px tall (primary controls meet the 40px target), 16px side padding, 14px medium Inter.
- **Primary:** Ink Blue fill, white text; 90% fill on hover. In dark theme it inverts to #dbe4f7 with #10192e text.
- **Secondary:** Sheet fill, Field Rule border, Ink text; Hover Wash on hover.
- **Danger:** Paper fill, 60% Error Red border, Error Red text; Error Red Soft on hover. A solid red destructive variant exists for confirm steps.
- **Focus:** 3px ring in Focus Blue at 50%, plus the global 2px outline offset 2px. Disabled at 50% opacity.

### Badges (document states)
- **Style:** 4px radius, 2px by 8px padding, 12px semibold, transparent border. Soft ground with state-colour text: info (Signed), success (Live), warning (Awaiting), neutral (Withdrawn, Draft, platforms), danger (errors).
- **State:** Always a word, never a dot alone.

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** Sheet on Cool Paper.
- **Shadow Strategy:** None (see Elevation).
- **Border:** 1px Hairline.
- **Internal Padding:** 20px for panels and empty states; 16px side padding for list and table rows.

### Inputs / Fields
- **Style:** Sheet fill, 1px Field Rule border, 6px radius, 40px tall in TextField, 12px side padding, max width 448px. Label above with 8px gap; hint below in Graphite 14px.
- **Focus:** Border turns Focus Blue with a 3px ring at 50%.
- **Error / Disabled:** Border turns Error Red, the hint is replaced by the error in Error Red and tied with aria-describedby. Disabled at 50% opacity. Native selects match at 36px.

### Navigation
- **Sidebar:** Ink Blue ground. Top: "PatchPilot" 15px bold white, the console name in 12px muted, then the org switcher. Then org nav (Apps, Members, API tokens, Settings) with 16px lucide icons, then an "Apps" group with the current app's sub-nav. Active item on Raised Ink. Footer: account and API status panel.
- **Top bar:** 56px, sticky, hairline bottom, breadcrumbs.
- **Mobile:** Sidebar becomes an off-canvas sheet behind the toggle.

### Header Block (signature)
The standards-document header: a two-column ruled box in mono 13px/24px on Sheet, 16px by 20px padding per column, label in Graphite followed by a colon, value in Ink. Left column names the record (organization, app, platform); right column, right-aligned from sm, names its state (current release, supersedes, status). Stacks to one column on mobile. On the public site it sits inside the ink band with sidebar tones.

### Numbered Section (signature)
An h2 at 16px bold with its number in mono Signed Blue (aria-hidden), a one-sentence Graphite description under it, and the section's action on the right. Anchored with a 80px scroll margin so the sticky top bar never hides it.

### Staff Console Marker
The admin app overrides the sidebar to Burnt Umber, shows a "Staff only" badge (11px bold uppercase, wide tracking, Staff Amber fill, white text in light and black in dark) under the console name, and puts a 4px Staff Amber top border on the main region. Below md, where the sidebar is hidden, a "Staff" badge appears in the top bar instead.

### Empty State
A dashed Field Rule box at 6px radius on half-opacity Sheet, 20px padding: a semibold title, a sentence on how to create the missing thing, and the action when there is one. Never placeholder numbers.

## Do's and Don'ts

### Do:
- **Do** open every detail page with the mono header block, then the title and one sentence, then numbered sections.
- **Do** keep the sidebar ink blue (#1b2c4f light, #16284a dark) in both themes, and burnt umber (#3a2410 / #2a1a0b) only in the staff console.
- **Do** put each action in the heading of the section it belongs to.
- **Do** separate surfaces with 1px hairlines (#d5dbe5 / #2a3446) and a tone step, at 6px radius.
- **Do** set identifiers, hashes, sizes, timestamps and percentages in JetBrains Mono with tabular numerals, right-aligned in tables.
- **Do** give every status badge its word: Signed, Live, Awaiting, Superseded, Withdrawn, Draft.
- **Do** mark the staff console three ways: umber sidebar, "Staff only" marker, 4px amber top border.

### Don't:
- **Don't** build a dashboard of stat cards over a table; the page is a document, not a metrics wall.
- **Don't** use red (#c42b1c / #f2726a) for anything but errors and destructive actions.
- **Don't** put shadows on cards, panels, tables or the header block; shadows are for menus and sheets only.
- **Don't** set names, titles, prose or buttons in mono.
- **Don't** let section numbers be read aloud; keep them aria-hidden.
- **Don't** show placeholder numbers for features that are not built; use the empty state.
- **Don't** use staff amber or burnt umber anywhere in the customer console or public site.
