/**
 * A rollout on the shared 0-100% scale: the filled part is live, the outlined part is approved but not reached.
 * Decorative; the percentage text beside it carries the meaning.
 */
export function RolloutMeter({ current, max }: { current: number; max: number }) {
  return (
    <span aria-hidden className="relative block h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted">
      <span className="absolute inset-y-0 left-0 rounded-full bg-brand/20" style={{ width: `${max / 100}%` }} />
      <span className="absolute inset-y-0 left-0 rounded-full bg-brand" style={{ width: `${current / 100}%` }} />
    </span>
  );
}
