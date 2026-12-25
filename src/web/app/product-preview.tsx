import type { CSSProperties } from "react";
import { Check, ChevronsUpDown, House, KeyRound, LayoutGrid, Users } from "lucide-react";

import { delay } from "./motion";

const steps = [
  { pct: 5, state: "Published", d: 900 },
  { pct: 25, state: "Published", d: 1300 },
  { pct: 50, state: "Waiting for signature", d: 0 },
  { pct: 100, state: "Not prepared", d: 0 },
];

/**
 * An illustration of the customer console's deployment page, built in markup. Every value is a placeholder, so
 * the frame is hidden from assistive tech and described by its caption instead.
 */
export function ProductPreview() {
  return (
    <figure className="relative mx-auto max-w-5xl">
      <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-10 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(242_84_27/0.18),transparent)] blur-2xl" />
      <div aria-hidden className="overflow-hidden rounded-xl border border-white/15 bg-card text-left text-card-foreground shadow-2xl shadow-black/50 ring-1 ring-white/5">
        <div className="flex items-center gap-2 border-b bg-muted/60 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="mx-auto rounded-md border bg-background px-3 py-0.5 text-xs text-muted-foreground">PatchPilot · Customer console</span>
        </div>
        <div className="grid md:grid-cols-[13rem_minmax(0,1fr)]">
          <aside className="hidden flex-col gap-5 border-r bg-muted/30 p-3 text-sm md:flex">
            <div className="flex items-center gap-2 rounded-lg border bg-background px-2.5 py-2 shadow-xs">
              <span className="grid size-6 place-items-center rounded-md bg-gradient-to-br from-zinc-700 to-zinc-900 text-[11px] font-semibold text-white">Y</span>
              <span className="truncate font-medium">Your team</span>
              <ChevronsUpDown className="ml-auto size-3.5 text-muted-foreground" />
            </div>
            <ul className="space-y-0.5 text-muted-foreground">
              {[
                [House, "Home"],
                [Users, "Members"],
                [KeyRound, "API tokens"],
              ].map(([Icon, label]) => {
                const I = Icon as typeof House;
                return (
                  <li key={label as string} className="flex items-center gap-2 rounded-md px-2.5 py-1.5">
                    <I className="size-4" />
                    {label as string}
                  </li>
                );
              })}
            </ul>
            <div>
              <p className="px-2.5 text-xs text-muted-foreground">Apps</p>
              <ul className="mt-1.5 space-y-0.5">
                <li className="flex items-center gap-2 rounded-md bg-accent px-2.5 py-1.5 font-medium">
                  <span className="grid size-5 place-items-center rounded-md bg-primary text-[10px] font-semibold text-primary-foreground">Y</span>
                  your-app
                </li>
                <li className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-muted-foreground">
                  <LayoutGrid className="size-4" />
                  All apps
                </li>
              </ul>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-3 text-sm">
              <p className="truncate text-muted-foreground">
                your-app <span className="px-1 text-border">/</span> Deployments <span className="px-1 text-border">/</span>
                <span className="font-medium text-foreground">3f9a1c</span>
              </p>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">Y</span>
            </div>
            <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_15rem]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xl font-semibold tracking-tight">
                    Deployment <span className="font-mono">3f9a1c</span>
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                    <span className="pulse-ring size-1.5 rounded-full bg-success" />
                    Rolling out
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">production · Android</p>

                <div className="mt-6 rounded-lg border p-4">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium">Rollout</span>
                    <span className="text-muted-foreground">
                      <span className="font-semibold text-foreground">25%</span> of devices
                    </span>
                  </div>
                  <div className="relative mt-3 h-2.5 rounded-full bg-muted">
                    <div className="meter-fill h-full rounded-full bg-brand" style={{ "--w": "25%" } as CSSProperties} />
                    <div className="absolute -top-1 left-1/2 h-4.5 w-0.5 rounded-full bg-warning" />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
                    <span>0%</span>
                    <span>Next step 50%</span>
                    <span>100%</span>
                  </div>
                </div>

                <ol className="mt-4 divide-y rounded-lg border text-sm">
                  {steps.map((s) => (
                    <li key={s.pct} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="flex items-center gap-2.5">
                        {s.state === "Published" ? (
                          <span className="pop grid size-5 place-items-center rounded-full bg-success-soft text-success" style={delay(s.d)}>
                            <Check className="size-3.5" strokeWidth={3} />
                          </span>
                        ) : s.state === "Waiting for signature" ? (
                          <span className="size-5 animate-spin rounded-full border-2 border-warning/30 border-t-warning [animation-duration:1.4s]" />
                        ) : (
                          <span className="size-5 rounded-full border-2 border-dashed border-input" />
                        )}
                        Roll out to {s.pct}%
                      </span>
                      {s.state === "Waiting for signature" ? (
                        <span className="flex items-center gap-2">
                          <span className="skeleton-shimmer hidden h-2 w-16 rounded-full bg-muted sm:block" />
                          <span className="text-warning">{s.state}</span>
                        </span>
                      ) : (
                        <span className={s.state === "Published" ? "text-muted-foreground" : "text-muted-foreground/70"}>{s.state}</span>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
              <dl className="h-fit divide-y rounded-lg border text-sm">
                {[
                  ["Update", "8c21e0"],
                  ["Channel", "production"],
                  ["Approval", "Approved"],
                  ["Signed with", "deployment key"],
                  ["Fallback", "store build"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="truncate font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-5 text-center text-sm text-zinc-400">
        Illustration of the console&apos;s deployment page: each rollout step waits for your deployment key before it reaches devices.
      </figcaption>
    </figure>
  );
}
