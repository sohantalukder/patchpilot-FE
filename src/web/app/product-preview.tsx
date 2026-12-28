import { Badge } from "@patchpilot/ui/components/badge";
import { Bell, ChevronRight, ChevronsUpDown, CircleHelp, Copy, History, House, KeyRound, LifeBuoy, PanelLeft, Plus, Search, Settings } from "lucide-react";

import { WindowFrame } from "./window-frame";

/** The console's app pages, in its own order (navigation.ts in the customer app). */
const appPages = ["Overview", "Insights", "Deployments", "Updates", "Data", "Store", "Releases", "Runtimes", "Signing keys"];
const workspace = [
  [KeyRound, "API tokens"],
  [History, "Activity"],
  [Settings, "Settings"],
  [LifeBuoy, "Support"],
] as const;

/** Example rollout: approved up to 100%, 5% and 25% signed, 50% prepared and waiting for the deployment key. */
const steps = [
  { pct: 5, g: 1, state: "Signed" },
  { pct: 25, g: 2, state: "Current" },
  { pct: 50, g: 3, state: "Unsigned" },
] as const;

const details = [
  ["Deployment ID", <span key="id" className="inline-flex items-center gap-1.5 font-mono text-[13px]">3f9a1c <Copy className="size-3.5 text-muted-foreground" /></span>],
  ["App", "your-app"],
  ["Channel", "production · Android"],
  ["Update", "8c21e0"],
  ["Rollout", "25% of 100%"],
  ["Generation", "2"],
  ["Approval", "Approved"],
  ["Requested", "Dec 27 · CLI"],
] as const;

const row = "grid grid-cols-[5.5rem_minmax(0,1fr)_6.5rem] items-center gap-4";

function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sm text-sidebar-foreground md:flex">
      <div className="flex h-14 items-center gap-1.5 border-b border-sidebar-border px-3">
        <span className="flex h-8 flex-1 items-center gap-2 rounded-md border bg-background px-2.5 text-[13px] text-muted-foreground">
          <Search className="size-4" /> Search…
          <kbd className="ml-auto rounded border px-1 font-sans text-[11px]">⌘K</kbd>
        </span>
        <span className="relative grid size-8 place-items-center rounded-md text-sidebar-muted">
          <Bell className="size-4" />
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-brand" />
        </span>
      </div>
      <div className="flex-1 space-y-4 px-2 pt-3">
        <p className="flex h-8 items-center gap-2 rounded-md px-2">
          <House className="size-4" /> Home
        </p>
        <div>
          <p className="flex items-center justify-between px-2 text-[11px] font-medium tracking-wide text-sidebar-muted uppercase">
            Apps <Plus className="size-3.5" />
          </p>
          <p className="mt-1 flex h-8 items-center gap-2 rounded-md px-2">
            <ChevronRight className="size-3.5 rotate-90 text-sidebar-muted" />
            <span className="grid size-5 place-items-center rounded-[5px] bg-zinc-800 text-[10px] font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">Y</span>
            your-app
            <span className="ml-auto size-1.5 rounded-full bg-brand" />
          </p>
          <ul className="mx-3.5 flex flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 text-[13px]">
            {appPages.map((p) => (
              <li
                key={p}
                className={`flex h-7 items-center rounded-md px-2 ${p === "Deployments" ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : ""}`}
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="px-2 text-[11px] font-medium tracking-wide text-sidebar-muted uppercase">Workspace</p>
          <ul className="mt-1">
            {workspace.map(([Icon, label]) => (
              <li key={label} className="flex h-8 items-center gap-2 rounded-md px-2">
                <Icon className="size-4" /> {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="space-y-1 border-t border-sidebar-border p-2">
        <p className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px]">
          <CircleHelp className="size-4 text-sidebar-muted" /> Help
          <span className="ml-auto text-[11px] text-sidebar-muted">Docs · Support</span>
        </p>
        <div className="flex items-center gap-2.5 rounded-md p-2">
          <span className="grid size-8 place-items-center rounded-md bg-zinc-800 text-xs font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">Y</span>
          <span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate text-[13px] font-medium">Your team</span>
            <span className="truncate text-xs text-sidebar-muted">you@example.com</span>
          </span>
          <ChevronsUpDown className="size-4 text-sidebar-muted" />
        </div>
      </div>
    </aside>
  );
}

function StepTrack() {
  return (
    <div className="rounded-xl border bg-card p-6 shadow-xs">
      <div className={`${row} mb-2`}>
        <span />
        <span className="relative h-4 text-[11px] text-muted-foreground tabular-nums">
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t} className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${t % 50 ? "max-sm:hidden" : ""}`} style={{ left: `${t}%` }}>
              {t}%
            </span>
          ))}
        </span>
        <span />
      </div>
      <ol className="space-y-3.5">
        <li className={row}>
          <span className="text-xs font-medium text-muted-foreground">Approved</span>
          <span className="relative h-2 overflow-hidden rounded-full bg-muted">
            <span className="absolute inset-0 rounded-full border border-dashed border-input" />
          </span>
          <span className="text-[13px] tabular-nums">up to 100%</span>
        </li>
        {steps.map((s) => (
          <li key={s.g} className={row}>
            <span className="font-mono text-[13px]">
              {s.pct}% <span className="text-muted-foreground">g{s.g}</span>
            </span>
            <span className="relative h-2 rounded-full bg-muted">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${s.state === "Unsigned" ? "border border-brand bg-info-soft" : "bg-brand"} ${s.state === "Current" ? "ring-2 ring-info/30" : ""}`}
                style={{ width: `${s.pct}%` }}
              />
            </span>
            <span className={`text-xs font-medium ${s.state === "Current" ? "text-success" : s.state === "Signed" ? "text-foreground" : "text-warning"}`}>{s.state}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The customer console's deployment page, redrawn with the console's own layout and classes and example values:
 * the apps tree in the sidebar, the rollout track, the step waiting for the deployment key and the details card.
 * Headings are plain text so the home page keeps one h1; the frame is inert, hidden from assistive tech and
 * described by its caption.
 */
export function ProductPreview() {
  return (
    <figure className="relative mx-auto">
      <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-10 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(242_84_27/0.18),transparent)] blur-2xl" />
      <div inert aria-hidden className="select-none">
        <WindowFrame title="PatchPilot · Customer console" className="border-white/15 shadow-2xl shadow-black/50 ring-1 ring-white/5">
          <div className="flex">
            <Sidebar />
            <div className="min-w-0 flex-1 bg-background">
              <div className="flex h-14 items-center gap-2 border-b px-4 sm:px-6 lg:px-10">
                <PanelLeft className="size-4 text-muted-foreground" />
                <span className="mx-1 h-5 w-px bg-border" />
                <p className="flex min-w-0 items-center gap-1.5 text-sm">
                  <span className="truncate text-muted-foreground">Your team</span>
                  <span className="text-muted-foreground/60">/</span>
                  <span className="truncate font-medium">your-app</span>
                </p>
              </div>

              <div className="space-y-10 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-3 font-heading text-2xl font-semibold tracking-tight">
                    <span>production · Android · 8c21e0</span>
                    <Badge variant="success">Active</Badge>
                  </p>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-6 text-muted-foreground">
                    Prepare each rollout step here, then sign it with your deployment key in the CLI. Nothing reaches devices unsigned.
                  </p>
                </div>

                <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-10">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-semibold tracking-tight">Rollout</p>
                    <p className="mt-0.5 mb-3 text-sm text-muted-foreground">Each step on the same 0–100% scale. Installations already in the rollout stay in it.</p>
                    <div className="space-y-4">
                      <StepTrack />
                      <div className="rounded-xl border bg-card p-6 shadow-xs">
                        <div className="flex flex-wrap gap-2">
                          <span className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium">Pause</span>
                          <span className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium">Withdraw</span>
                        </div>
                        <div className="mt-5 rounded-lg border border-warning/30 bg-warning-soft p-4">
                          <p className="text-sm font-medium">Generation 3 (rollout to 50%) is waiting for your deployment key.</p>
                          <p className="mt-3 flex items-center justify-between gap-3 overflow-hidden rounded-md border bg-background px-3 py-2 font-mono text-[13px]">
                            <span className="truncate">patchpilot deploy sign 3f9a1c --key &lt;deployment key&gt;</span>
                            <Copy className="size-3.5 shrink-0 text-muted-foreground" />
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border bg-card text-card-foreground shadow-xs">
                    <p className="border-b px-5 py-3 text-sm font-semibold">Details</p>
                    <dl className="divide-y text-sm">
                      {details.map(([k, v]) => (
                        <div key={k} className="flex items-start justify-between gap-4 px-5 py-2.5">
                          <dt className="shrink-0 text-muted-foreground">{k}</dt>
                          <dd className="min-w-0 text-right break-words">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </WindowFrame>
      </div>
      <figcaption className="mt-5 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-center text-sm text-muted-foreground">
        <span className="rounded-sm border px-1.5 py-0.5 text-xs font-semibold">Illustration with example data</span>
        <span className="text-pretty">The console&apos;s deployment page: each rollout step waits for your deployment key before it reaches devices.</span>
      </figcaption>
    </figure>
  );
}
