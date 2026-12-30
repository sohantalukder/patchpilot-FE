const box = "fill-card stroke-input";
const label = "fill-foreground font-sans text-[length:calc(var(--dg,1)*15px)] font-semibold";
const note = "fill-muted-foreground font-sans text-[length:calc(var(--dg,1)*13.5px)]";
const step = "fill-info font-mono text-[length:calc(var(--dg,1)*12.5px)] font-medium";
const line = "draw stroke-info fill-none";

function Arrowhead({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" className="fill-info" />
    </marker>
  );
}

/** Wide layout: machine, PatchPilot and device side by side. */
function Wide() {
  return (
    <svg viewBox="0 0 960 300" className="hidden w-full [--dg:var(--dg-wide,1)] @min-[44rem]:block" aria-hidden>
      <defs>
        <Arrowhead id="head-wide" />
      </defs>
      <rect x="1" y="30" width="258" height="240" rx="10" className={box} />
      <text x="20" y="62" className={label}>Your machine</text>
      <text x="20" y="84" className={note}>PatchPilot CLI</text>
      <rect x="20" y="104" width="220" height="40" rx="4" className="fill-info-soft stroke-none" />
      <text x="34" y="129" className="fill-info font-mono text-[length:calc(var(--dg,1)*13px)]">content key</text>
      <rect x="20" y="186" width="220" height="40" rx="4" className="fill-info-soft stroke-none" />
      <text x="34" y="211" className="fill-info font-mono text-[length:calc(var(--dg,1)*13px)]">deployment key</text>

      <rect x="351" y="30" width="258" height="240" rx="10" className={box} />
      <text x="370" y="62" className={label}>PatchPilot</text>
      <text x="370" y="84" className={note}>stores and serves</text>
      <text x="370" y="232" className={note}>holds no signing key</text>
      <text x="370" y="252" className={note}>cannot publish alone</text>

      <rect x="701" y="30" width="258" height="240" rx="10" className={box} />
      <text x="720" y="62" className={label}>Device</text>
      <text x="720" y="84" className={note}>your app with the SDK</text>
      <text x="720" y="150" className="fill-foreground font-sans text-[length:calc(var(--dg,1)*13px)] font-semibold">verifies both</text>
      <text x="720" y="170" className="fill-foreground font-sans text-[length:calc(var(--dg,1)*13px)] font-semibold">signatures</text>
      <text x="720" y="212" className={note}>activates on next launch</text>
      <text x="720" y="232" className={note}>or falls back to the</text>
      <text x="720" y="252" className={note}>store build</text>

      <path d="M244 124H346" className={line} style={{ ["--len" as string]: "110" }} markerEnd="url(#head-wide)" />
      <text x="262" y="114" className={step}>1 bundle</text>
      <path d="M244 206H346" className={`${line} [animation-delay:.35s]`} style={{ ["--len" as string]: "110" }} markerEnd="url(#head-wide)" />
      <text x="262" y="196" className={step}>2 step</text>
      <path d="M612 160H696" className={`${line} [animation-delay:.7s]`} style={{ ["--len" as string]: "90" }} markerEnd="url(#head-wide)" />
      <text x="624" y="150" className={step}>3 both</text>
    </svg>
  );
}

/** Narrow layout: the same flow stacked top to bottom. */
function Narrow() {
  return (
    <svg viewBox="0 0 360 560" className="mx-auto w-full max-w-[400px] @min-[44rem]:hidden" aria-hidden>
      <defs>
        <Arrowhead id="head-narrow" />
      </defs>
      <rect x="1" y="1" width="358" height="150" rx="10" className={box} />
      <text x="18" y="32" className={label}>Your machine</text>
      <rect x="18" y="50" width="150" height="36" rx="4" className="fill-info-soft" />
      <text x="28" y="73" className="fill-info font-mono text-[length:calc(var(--dg,1)*12px)]">content key</text>
      <rect x="190" y="50" width="152" height="36" rx="4" className="fill-info-soft" />
      <text x="200" y="73" className="fill-info font-mono text-[length:calc(var(--dg,1)*12px)]">deployment key</text>
      <text x="18" y="126" className={note}>signs the bundle, then each step</text>

      <path d="M180 156V222" className={line} style={{ ["--len" as string]: "70" }} markerEnd="url(#head-narrow)" />
      <text x="192" y="196" className={step}>1 bundle · 2 step</text>

      <rect x="1" y="228" width="358" height="120" rx="10" className={box} />
      <text x="18" y="260" className={label}>PatchPilot</text>
      <text x="18" y="284" className={note}>stores and serves</text>
      <text x="18" y="306" className={note}>holds no signing key</text>
      <text x="18" y="326" className={note}>cannot publish alone</text>

      <path d="M180 352V418" className={`${line} [animation-delay:.4s]`} style={{ ["--len" as string]: "70" }} markerEnd="url(#head-narrow)" />
      <text x="192" y="392" className={step}>3 both</text>

      <rect x="1" y="424" width="358" height="134" rx="10" className={box} />
      <text x="18" y="456" className={label}>Device</text>
      <text x="18" y="482" className="fill-foreground font-sans text-[length:calc(var(--dg,1)*14px)] font-semibold">verifies both signatures</text>
      <text x="18" y="508" className={note}>activates on next launch,</text>
      <text x="18" y="528" className={note}>or falls back to its last good bundle</text>
    </svg>
  );
}

/** The two-key flow, drawn in the page's hairline style. The figure caption carries the meaning for screen readers. */
export function TwoKeyDiagram() {
  return (
    <figure className="@container rounded-xl border bg-card p-4 shadow-xs sm:p-6">
      <Wide />
      <Narrow />
      <figcaption className="mt-4 max-w-[38em] text-pretty text-sm leading-6 text-muted-foreground">
        Your machine signs the bundle with the content key (1) and each rollout step with the deployment key (2). PatchPilot stores and
        serves both (3). The device installs the update only when both signatures check out.
      </figcaption>
    </figure>
  );
}
