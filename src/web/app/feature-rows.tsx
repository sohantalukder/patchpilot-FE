import { ArrowLeft, Check, FileCode2, FolderOpen, KeyRound, RotateCcw, TriangleAlert, UserCheck } from "lucide-react";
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
          <span className="block font-medium">Back on the store build</span>
          <span className="block text-xs text-muted-foreground">The build it got from the app store</span>
        </span>
        <ArrowLeft className="ml-auto size-4 text-success" />
      </div>
    </div>
  );
}

const rows: { title: string; body: string; points: string[]; visual: ReactNode }[] = [
  {
    title: "Signed bundles",
    body: "The CLI signs your Hermes bundle and changed assets with your content key before they leave your machine.",
    points: ["Kept on the machine that signs, never in the console or CI logs.", "A device will not install an update without that signature."],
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
    body: "A device that can't start an update returns to the build it got from the app store.",
    points: ["The app activates the update on next launch.", "Native code, native modules and permissions ship through the stores, never over the air."],
    visual: <FallbackVisual />,
  },
];

/** The three core capabilities as alternating text and animated illustration rows. */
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
