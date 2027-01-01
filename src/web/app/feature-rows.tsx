import { Activity, ArrowLeft, Check, FileCode2, FolderOpen, KeyRound, RotateCcw, TriangleAlert, UserCheck } from "lucide-react";
import type { ReactNode } from "react";

import { delay } from "./motion";

const card = "rounded-2xl border bg-card p-6 shadow-xs sm:p-8";

function SignVisual() {
  return (
    <div aria-hidden className={`${card} space-y-3`}>
      {[
        [FileCode2, "index.android.bundle"],
        [FolderOpen, "assets/ (changed files)"],
      ].map(([Icon, name], i) => {
        const I = Icon as typeof FileCode2;
        return (
          <div key={name as string} className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-sm">
            <I className="size-4 text-muted-foreground" />
            <span className="font-mono text-[13px]">{name as string}</span>
            <span className="pop ml-auto grid size-5 place-items-center rounded-full bg-success-soft text-success" style={delay(300 + i * 250)}>
              <Check className="size-3.5" strokeWidth={3} />
            </span>
          </div>
        );
      })}
      <div className="flex items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm">
        <span className="pulse-ring grid size-8 place-items-center rounded-full bg-success-soft text-success">
          <KeyRound className="size-4" />
        </span>
        <span>
          <span className="block font-medium">Signed with your content key</span>
          <span className="block text-xs text-muted-foreground">On your machine, before upload</span>
        </span>
      </div>
    </div>
  );
}

function RolloutVisual() {
  return (
    <div aria-hidden className={card}>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted-foreground">production rollout</p>
          <p className="mt-1 h-10 overflow-hidden font-heading text-4xl leading-10 font-semibold tracking-tight tabular-nums">
            <span className="ticker block [--final:-5rem] [&>span]:block [&>span]:h-10">
              <span>5%</span>
              <span>25%</span>
              <span>50%</span>
              <span>100%</span>
            </span>
          </p>
        </div>
        <span className="rounded-md bg-info-soft px-2 py-1 text-xs font-medium text-info">Each step signed</span>
      </div>
      <div className="mt-6 grid grid-cols-4 gap-1.5">
        {[5, 25, 50, 100].map((p, i) => (
          <div key={p}>
            <div className={`h-2 rounded-full ${i < 3 ? "bg-brand" : "bg-muted"}`} />
            <p className="mt-1.5 text-xs text-muted-foreground">{p}%</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-sm">
        <UserCheck className="size-4 text-success" />
        <span>Approved by a second teammate</span>
        <span className="ml-auto text-xs text-muted-foreground">protected channel</span>
      </div>
    </div>
  );
}

function FallbackVisual() {
  return (
    <div aria-hidden className={`${card} space-y-3`}>
      <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-sm">
        <span className="grid size-8 place-items-center rounded-full bg-danger-soft text-destructive">
          <TriangleAlert className="size-4" />
        </span>
        <span>
          <span className="block font-medium">Update 8c21e0 failed to start</span>
          <span className="block text-xs text-muted-foreground">On the device</span>
        </span>
      </div>
      <div className="flex justify-center py-1 text-muted-foreground">
        <svg viewBox="0 0 24 40" className="h-10 w-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path className="dash-flow" d="M12 2v34" />
          <path d="M7 31l5 6 5-6" />
        </svg>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-success/40 bg-success-soft/50 px-4 py-3 text-sm">
        <span className="grid size-8 place-items-center rounded-full bg-success-soft text-success">
          <RotateCcw className="size-4" />
        </span>
        <span>
          <span className="block font-medium">Back on the last good bundle</span>
          <span className="block text-xs text-muted-foreground">The update it ran before, or the store bundle</span>
        </span>
        <ArrowLeft className="ml-auto size-4 text-success" />
      </div>
    </div>
  );
}

const issues = [
  { type: "TypeError", where: "CheckoutScreen.tsx:88", events: "1.2k", tag: "Escalating", tone: "bg-danger-soft text-destructive", bars: [2, 3, 2, 5, 8, 12] },
  { type: "StateError", where: "cart_repository.dart:41", events: "312", tag: "New", tone: "bg-info-soft text-info", bars: [0, 0, 1, 3, 4, 5] },
  { type: "ANR", where: "PaymentActivity.kt:127", events: "58", tag: "Regressed", tone: "bg-warning-soft text-warning", bars: [1, 0, 0, 2, 2, 3] },
];

function MonitorVisual() {
  return (
    <div aria-hidden className={`${card} space-y-3`}>
      <p className="text-sm text-muted-foreground">Issues · production</p>
      {issues.map((i) => (
        <div key={i.type} className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-sm">
          <span className="min-w-0">
            <span className="block font-medium">{i.type}</span>
            <span className="block truncate font-mono text-xs text-muted-foreground">{i.where}</span>
          </span>
          <span className="ml-auto flex h-6 items-end gap-0.5">
            {i.bars.map((b, n) => (
              <span key={n} className="w-1 rounded-sm bg-brand/70" style={{ height: `${Math.max(2, b * 2)}px` }} />
            ))}
          </span>
          <span className="w-10 text-right font-mono text-xs tabular-nums">{i.events}</span>
          <span className={`hidden rounded-md px-2 py-0.5 text-xs font-medium sm:inline ${i.tone}`}>{i.tag}</span>
        </div>
      ))}
      <div className="flex items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm">
        <Activity className="size-4 text-brand" />
        <span>Crash-free sessions 99.2%, under 99.5%</span>
        <span className="ml-auto text-xs text-muted-foreground">rollout paused</span>
      </div>
    </div>
  );
}

const rows: { title: string; body: string; points: string[]; visual: ReactNode }[] = [
  {
    title: "Signed bundles",
    body: "The CLI signs your Hermes bundle and changed assets with your content key before they leave your machine.",
    points: ["A device will not install an update without that signature."],
    visual: <SignVisual />,
  },
  {
    title: "Staged rollouts",
    body: "Step from a few percent to everyone. Pause, resume or withdraw from the console.",
    points: ["Every step is signed with your deployment key.", "Protected channels wait for a different teammate with the right role to approve."],
    visual: <RolloutVisual />,
  },
  {
    title: "Automatic fallback",
    body: "An update that fails to start twice is set aside, and the app goes back to its last good bundle.",
    points: ["The app activates the update on next launch.", "Native code, native modules and permissions ship through the stores, never over the air."],
    visual: <FallbackVisual />,
  },
  {
    title: "App monitoring",
    body: "Errors, crashes, ANRs and hangs from every device, grouped into issues with stack traces in your own source, plus logs, performance and masked session replays.",
    points: [
      "Nothing leaves a device before the user consents, and secrets are redacted on the device.",
      "A crash-free rate that drops can pause a rollout and alert your team.",
    ],
    visual: <MonitorVisual />,
  },
];

/** The core capabilities as alternating text and illustration rows. */
export function FeatureRows() {
  return (
    <section id="features" aria-label="Features" className="scroll-mt-20 py-20 lg:py-28">
      <div className="space-y-20 lg:space-y-28">
        {rows.map((r, i) => (
          <div key={r.title} className="reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className={i % 2 ? "lg:order-2" : ""}>
              <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{r.title}</h2>
              <p className="mt-4 text-lg leading-8 text-pretty text-muted-foreground">{r.body}</p>
              <ul className="mt-6 space-y-2.5">
                {r.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                      <Check aria-hidden className="size-3.5" strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={`min-w-0 transition-transform duration-200 hover:-translate-y-1 ${i % 2 ? "lg:order-1" : ""}`}>{r.visual}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
