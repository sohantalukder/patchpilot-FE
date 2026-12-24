/** Reads a rollout percentage (0.01 to 100, at most two decimals) as basis points, or explains what's wrong. */
export function parsePercent(text: string): { bp: number } | { error: string } {
  const t = text.trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return { error: "Enter a percentage such as 5 or 0.5." };
  const bp = Math.round(Number(t) * 100);
  if (bp < 1 || bp > 10000) return { error: "A rollout is between 0.01% and 100%." };
  return { bp };
}

/** Basis points as a percentage label, e.g. 250 → "2.5%". */
export function percentLabel(bp: number): string {
  return `${bp / 100}%`;
}
