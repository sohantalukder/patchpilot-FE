"use client";

import { CirclePause } from "lucide-react";
import { useId, useState } from "react";

const devices = 200;
/** Installations each dot stands for, so the guardrail can use a real minimum sample. */
const perDot = 10;
const total = (devices * perDot).toLocaleString("en-US");
const n = (dots: number) => (dots * perDot).toLocaleString("en-US");
const steps = [1, 5, 25, 50, 100];
/** The illustrative guardrail's maximum rollback rate, in percent. */
const limit = 10;
/** The guardrail's minimum sample, in installations: the smallest a real guardrail allows (ADR-0017). */
const sample = 100;

/** A small seeded random generator, so the server and the browser draw the same devices. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seeded(2026);
/** Each device's fixed place in the rollout, like a real rollout seed: raising the percentage only adds devices. */
const keys = Array.from({ length: devices }, () => rand());
const sorted = [...keys].sort((a, b) => a - b);
const rank = keys.map((k) => sorted.indexOf(k));
/** Whether the bad update fails its health check on the device at each rollout place. */
const failsAt = Array.from({ length: devices }, () => rand() < 0.3);

const reachedAt = (pct: number) => Math.round((pct * devices) / 100);
const rolledBackOf = (n: number) => failsAt.slice(0, n).filter(Boolean).length;

/** Where a rollout at `pct` ends up, and the step at which a bad update trips the guardrail, if it does. */
export function simulate(pct: number, bad: boolean) {
  if (bad) {
    for (const s of steps.filter((s) => s <= pct)) {
      const n = reachedAt(s);
      if (n * perDot >= sample && rolledBackOf(n) * 100 > limit * n) return { reached: n, rolledBack: rolledBackOf(n), pausedAt: s };
    }
  }
  const reached = reachedAt(pct);
  return { reached, rolledBack: bad ? rolledBackOf(reached) : 0, pausedAt: undefined };
}

function readout(pct: number, bad: boolean) {
  const { reached, rolledBack, pausedAt } = simulate(pct, bad);
  const rate = reached ? Math.round((rolledBack * 100) / reached) : 0;
  const rest = devices - reached;
  if (pausedAt !== undefined) {
    return `At ${pct} %: the guardrail paused the rollout at ${pausedAt} %. ${n(reached)} of ${total} installations got the update and ${n(rolledBack)} rolled back on the device to the previous bundle (${rate} %, above the ${limit} % limit). The other ${n(rest)} are not offered it until someone resumes the rollout.`;
  }
  const head = `At ${pct} %: ${n(reached)} of ${total} installations get the update.`;
  if (!bad) return `${head} The other ${n(rest)} stay on the current version.`;
  const guard = reached * perDot < sample ? `The guardrail waits until ${sample} installations have started it.` : `That is ${rate} %, under the ${limit} % limit.`;
  return `${head} ${n(rolledBack)} of them fail the health check and roll back on the device to the previous bundle. ${guard}`;
}

type State = "updated" | "current" | "rolledBack";

function Dot({ state, x, y }: { state: State; x: number; y: number }) {
  const anim = "pop origin-center [transform-box:fill-box]";
  if (state === "updated") return <circle cx={x} cy={y} r={5} className={`fill-info ${anim}`} />;
  if (state === "rolledBack") return <path d={`M${x} ${y - 6.5}L${x + 6.5} ${y}L${x} ${y + 6.5}L${x - 6.5} ${y}z`} className={`fill-warning ${anim}`} />;
  return <circle cx={x} cy={y} r={4.25} className="fill-none stroke-neutral" strokeWidth={1.5} />;
}

function Swatch({ state }: { state: State }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
      <Dot state={state} x={8} y={8} />
    </svg>
  );
}

const legend: [State, string][] = [
  ["updated", "Gets the update"],
  ["current", "Stays on the current version"],
  ["rolledBack", "Rolled back on device, back to the previous bundle"],
];

/**
 * An illustration of a staged rollout over 2,000 made-up installations, one dot for every 10. The slider steps through typical rollout percentages,
 * and "Show a bad update" makes some devices roll back so the guardrail can pause the rollout. The default state is
 * rendered on the server, so the readout and grid make sense before any script runs.
 */
export function RolloutSimulator() {
  const [stepIndex, setStepIndex] = useState(2);
  const [bad, setBad] = useState(false);
  const id = useId();
  const pct = steps[stepIndex] ?? 25;
  const { reached, pausedAt } = simulate(pct, bad);
  const text = readout(pct, bad);

  return (
    <figure className="rounded-xl border bg-card p-4 shadow-xs sm:p-6">
      <p className="inline-flex rounded-sm border px-2 py-0.5 text-xs font-semibold text-muted-foreground">Illustration</p>

      <div className="mt-4 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-pct`} className="text-sm font-medium">
              Rollout percentage
            </label>
            <output htmlFor={`${id}-pct`} className="font-mono text-lg font-semibold tabular-nums">
              {pct} %
            </output>
          </div>
          <input
            id={`${id}-pct`}
            type="range"
            min={0}
            max={steps.length - 1}
            step={1}
            value={stepIndex}
            aria-valuetext={`${pct} %`}
            onChange={(e) => setStepIndex(Number(e.target.value))}
            className="mt-2 h-9 w-full cursor-pointer accent-info"
          />
          <div aria-hidden className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
            {steps.map((s) => (
              <span key={s}>{s} %</span>
            ))}
          </div>
        </div>
        <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={bad} onChange={(e) => setBad(e.target.checked)} className="size-4 accent-warning" />
          Show a bad update
        </label>
      </div>

      <svg viewBox="0 0 320 160" className="mt-6 w-full max-w-2xl" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-readout`}>
        <title id={`${id}-title`}>{`${total} installations in a staged rollout, one dot for every ${perDot}`}</title>
        {rank.map((r, i) => {
          const state: State = r < reached ? (bad && failsAt[r] ? "rolledBack" : "updated") : "current";
          return (
            <g key={`${i}-${state}`} style={{ ["--d" as string]: `${Math.min(r * 2, 400)}ms` }}>
              <Dot state={state} x={8 + (i % 20) * 16} y={8 + Math.floor(i / 20) * 16} />
            </g>
          );
        })}
      </svg>

      <ul className="mt-4 flex list-none! flex-wrap gap-x-6 gap-y-2 pl-0! text-sm leading-6 [&>li]:mt-0!">
        {legend.map(([state, word]) => (
          <li key={state} className="inline-flex items-center gap-2">
            <Swatch state={state} />
            {word}
          </li>
        ))}
      </ul>

      <div id={`${id}-readout`} aria-live="polite" className="mt-4 rounded-lg bg-muted/60 p-4 text-sm leading-6">
        {pausedAt !== undefined && (
          <p className="mb-2 flex items-center gap-2 font-semibold">
            <CirclePause aria-hidden className="size-4 shrink-0 text-warning" />
            Guardrail paused the rollout
          </p>
        )}
        <p>{text}</p>
      </div>

      <figcaption className="mt-4 max-w-[38em] text-pretty text-sm leading-6 text-muted-foreground">
        Illustration with {total} made-up installations, one dot for every {perDot}, not real data. Each installation keeps its place in the
        rollout, so raising the percentage only adds installations. The guardrail here pauses when more than {limit} % of started
        installations roll back, once {sample} have started, the smallest minimum a real guardrail allows. A guardrail only pauses the
        rollout. Rollback happens on each device, which goes back to the bundle it ran before.
      </figcaption>
    </figure>
  );
}
