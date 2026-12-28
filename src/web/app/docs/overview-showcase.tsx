import type { CSSProperties } from "react";
import { BarList, LineChart, lastDays } from "@patchpilot/ui/charts";
import { Check, ShieldCheck } from "lucide-react";

import { delay } from "../motion";
import { WindowFrame } from "../window-frame";

/** Example numbers for the illustration only; nothing here is measured. */
const thisUpdate = [0, 380, 1160, 1950, 2420, 5080, 7310];
const previousUpdate = [9620, 9200, 8430, 7660, 7230, 4590, 2410];

const steps = [
  { pct: 5, state: "done" },
  { pct: 25, state: "live" },
  { pct: 50, state: "waiting" },
  { pct: 100, state: "later" },
] as const;

const terminal = [
  { cmd: "patchpilot update create --platform android \\" },
  { cont: "--bundle build/patchpilot/android/bundle/index.android.bundle \\" },
  { cont: "--key .keys/content.pem" },
  { ok: "Uploaded the bundle and 14 assets" },
  { ok: "Draft manifest matches the upload" },
  { ok: "Signed with your content key: update 8c21e0" },
  { cmd: "patchpilot deploy step 3f9a1c --percent 25 --key .keys/deployment.pem" },
  { ok: "Step signed with your deployment key" },
];

function Console() {
  return (
    <WindowFrame title="PatchPilot · Customer console" className="shadow-xl shadow-black/10 dark:shadow-black/40">
      <div className="space-y-5 p-4 sm:p-6 lg:pr-48 lg:pb-28">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="font-heading text-lg font-semibold tracking-tight">
              Deployment <span className="font-mono">3f9a1c</span>
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
              <span className="size-1.5 rounded-full bg-success" />
              Rolling out
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">Update 8c21e0 · production · Android</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border p-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Rollout</span>
              <span className="text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">25%</span> of installations
              </span>
            </div>
            <div className="relative mt-3 h-2 rounded-full bg-muted">
              <div className="meter-fill h-full rounded-full bg-brand" style={{ "--w": "25%" } as CSSProperties} />
            </div>
            <ol className="mt-4 space-y-2 text-sm">
              {steps.map((s) => (
                <li key={s.pct} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    {s.state === "done" || s.state === "live" ? (
                      <span className="grid size-4.5 place-items-center rounded-full bg-success-soft text-success">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    ) : (
                      <span className={`size-4.5 rounded-full border-2 ${s.state === "waiting" ? "border-warning" : "border-dashed border-input"}`} />
                    )}
                    <span className="tabular-nums">{s.pct}%</span>
                  </span>
                  <span className={s.state === "waiting" ? "text-warning" : "text-muted-foreground"}>
                    {s.state === "done" ? "Published" : s.state === "live" ? "Live" : s.state === "waiting" ? "Needs your key" : "Not prepared"}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-lg border p-4">
            <p className="mb-3 text-sm font-medium">Installations by bundle</p>
            <BarList
              label="Installations by bundle, example data"
              rows={[
                { key: "new", label: <span className="font-mono">8c21e0</span>, value: 7310, note: "this update" },
                { key: "old", label: <span className="font-mono">5b07d4</span>, value: 2410, note: "previous" },
                { key: "store", label: "Store build", value: 260 },
              ]}
            />
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <p className="mb-2 text-sm font-medium">Installations, last 7 days</p>
          <LineChart
            label="Installations per day on this update and the previous one, example data"
            days={lastDays(7)}
            series={[
              { key: "new", label: "8c21e0", values: thisUpdate, color: "var(--chart-2)" },
              { key: "old", label: "5b07d4", values: previousUpdate, color: "var(--chart-1)", dashed: true },
            ]}
          />
        </div>
      </div>
    </WindowFrame>
  );
}

function Terminal() {
  return (
    <div className="fade-up overflow-hidden rounded-xl border border-white/10 bg-zinc-950 text-left shadow-2xl shadow-black/40" style={delay(300)}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="ml-2 font-mono text-xs text-zinc-400">~/your-app</span>
      </div>
      <pre className="p-4 font-mono text-[11.5px] leading-6 text-zinc-100 sm:text-[12.5px]">
        {terminal.map((l, i) => (
          <span key={i} className="block pl-[2ch] -indent-[2ch] whitespace-pre-wrap [overflow-wrap:anywhere]">
            {"cmd" in l ? (
              <>
                <span className="text-brand-text">$ </span>
                {l.cmd}
              </>
            ) : "cont" in l ? (
              <span className="text-zinc-300">{"    " + l.cont}</span>
            ) : (
              <>
                <span className="text-emerald-400">✓ </span>
                <span className="text-zinc-300">{l.ok}</span>
              </>
            )}
          </span>
        ))}
      </pre>
    </div>
  );
}

function Phone() {
  return (
    <div className="fade-up w-52 rounded-[2rem] border-4 border-zinc-800 bg-background p-2.5 shadow-2xl shadow-black/40 dark:border-zinc-700" style={delay(600)}>
      <div className="flex items-center justify-between px-3 pt-1 text-[11px] font-semibold">
        <span>9:41</span>
        <span className="h-4 w-14 rounded-full bg-zinc-900 dark:bg-zinc-800" />
        <span className="flex gap-0.5">
          <span className="h-2 w-0.5 rounded-sm bg-foreground" />
          <span className="h-2.5 w-0.5 rounded-sm bg-foreground" />
          <span className="h-3 w-0.5 rounded-sm bg-foreground" />
        </span>
      </div>
      <div className="mt-3 rounded-xl border bg-card p-3">
        <div className="flex items-start gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-success-soft text-success">
            <ShieldCheck className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">Update verified</p>
            <p className="text-[11px] leading-4 text-muted-foreground">Both signatures checked. Runs on next launch.</p>
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-2.5 px-1 pb-3">
        <div className="h-20 rounded-xl bg-muted" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2.5">
            <span className="size-9 rounded-lg bg-muted" />
            <span className="flex-1 space-y-1.5">
              <span className="block h-2 w-3/4 rounded-full bg-muted" />
              <span className="block h-2 w-1/2 rounded-full bg-muted/70" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The docs home's picture of one release: the console showing the rollout, the CLI that signed it, and a device that
 * checked both signatures. All values are examples. The drawing is inert and hidden from assistive tech; the caption
 * says what it shows.
 */
export function OverviewShowcase() {
  return (
    <figure className="mt-10">
      <div inert aria-hidden className="relative select-none lg:pb-36">
        <div className="lg:mr-16">
          <Console />
        </div>
        <div className="mt-4 lg:absolute lg:bottom-0 lg:left-4 lg:mt-0 lg:w-[70%]">
          <Terminal />
        </div>
        <div className="absolute top-20 right-0 hidden lg:block">
          <Phone />
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm leading-6 text-muted-foreground lg:mt-6">
        <span className="rounded-sm border px-1.5 py-0.5 text-xs font-semibold">Illustration with example data</span>
        <span className="max-w-[38em] text-pretty">
          You sign the update and each rollout step with the CLI, the console shows how far it has reached, and each device checks both
          signatures before it runs the update.
        </span>
      </figcaption>
    </figure>
  );
}
