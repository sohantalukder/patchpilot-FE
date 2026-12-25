import type { DeploymentStep } from "@patchpilot/api/customer";

import { percentLabel } from "../../deployment-rules";

type Props = { steps: DeploymentStep[]; maxBasisPoints: number };

const ticks = [0, 25, 50, 75, 100];

/**
 * Every rollout step drawn on one shared 0-100% scale, one row each, so 5%, 25% and 100% compare at a glance.
 * Signed steps are filled, unsigned ones outlined; the text column says which.
 */
export function StepTrack({ steps, maxBasisPoints }: Props) {
  const rollouts = steps.filter((s) => s.action !== "withdraw");
  const lastPublished = [...steps].reverse().find((s) => s.published);
  const row = "grid grid-cols-[5.5rem_minmax(0,1fr)_7.5rem] items-center gap-3";

  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <div className={`${row} mb-1`} aria-hidden>
        <span />
        <span className="relative h-4 text-[11px] text-muted-foreground tabular-nums">
          {ticks.map((t) => (
            // The track is about 90px wide on a phone: only 0, 50 and 100 fit there without overlapping.
            <span key={t} className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${t % 50 ? "max-sm:hidden" : ""}`} style={{ left: `${t}%` }}>
              {t}%
            </span>
          ))}
        </span>
        <span />
      </div>
      <ol aria-label="Rollout steps" className="space-y-2.5">
        <li className={row}>
          <span className="text-xs font-medium text-muted-foreground">Approved</span>
          <span className="relative h-2 overflow-hidden rounded-full bg-muted">
            <span className="absolute inset-y-0 left-0 rounded-full border border-dashed border-input" style={{ width: `${maxBasisPoints / 100}%` }} />
          </span>
          <span className="text-[13px] tabular-nums">up to {percentLabel(maxBasisPoints)}</span>
        </li>
        {rollouts.map((s) => {
          const current = s === lastPublished;
          return (
            <li key={s.id} className={row}>
              <span className="font-mono text-[13px]">
                {percentLabel(s.basisPoints)} <span className="text-muted-foreground">g{String(s.generation)}</span>
              </span>
              <span className="relative h-2 rounded-full bg-muted">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full ${s.published ? "bg-brand" : "border border-brand bg-info-soft"} ${current ? "ring-2 ring-info/30" : ""}`}
                  style={{ width: `max(${s.basisPoints / 100}%, 3px)` }}
                />
              </span>
              <span className={`text-xs font-medium ${current ? "text-success" : s.published ? "text-foreground" : "text-warning"}`}>
                {current ? "Current" : s.published ? "Signed" : "Unsigned"}
              </span>
            </li>
          );
        })}
        {steps.some((s) => s.action === "withdraw") ? (
          <li className={row}>
            <span className="text-xs font-medium">Withdraw</span>
            <span className="h-2 rounded-full border border-dashed border-destructive/60" />
            <span className="text-xs font-medium text-muted-foreground">
              {steps.find((s) => s.action === "withdraw")?.published ? "Signed" : "Unsigned"}
            </span>
          </li>
        ) : null}
      </ol>
      {rollouts.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No rollout steps yet.</p> : null}
    </div>
  );
}
