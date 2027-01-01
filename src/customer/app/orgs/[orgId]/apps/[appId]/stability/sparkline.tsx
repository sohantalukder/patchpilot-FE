import { countLabel } from "./issue-rules";

/** A small column per day (or hour) for an issue row; the label gives the total, so the shape is the only thing drawn. */
export function Sparkline({ daily, unit = "days" }: { daily: bigint[]; unit?: "days" | "hours" }) {
  const values = daily.map(Number);
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <svg viewBox={`0 0 ${values.length * 3} 20`} preserveAspectRatio="none" className="h-5 w-20" role="img" aria-label={`${countLabel(total, "event", "events")} over ${values.length} ${unit}`}>
      {values.map((v, i) => {
        const h = v === 0 ? 0 : Math.max(1.5, (v / max) * 20);
        return <rect key={i} x={i * 3} y={20 - h} width={2.2} height={h} className="fill-primary/70" />;
      })}
      <line x1={0} x2={values.length * 3} y1={19.75} y2={19.75} className="stroke-border" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
