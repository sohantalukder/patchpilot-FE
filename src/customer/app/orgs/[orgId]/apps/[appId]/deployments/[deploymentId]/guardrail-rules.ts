/** Reads the guardrail's minimum sample (100 to 1,000,000 started installations), or explains what's wrong. */
export function parseMinStarts(text: string): { value: number } | { error: string } {
  const t = text.trim().replaceAll(",", "");
  if (!/^\d{1,7}$/.test(t)) return { error: "Enter a whole number such as 500." };
  const value = Number(t);
  if (value < 100 || value > 1_000_000) return { error: "Between 100 and 1,000,000." };
  return { value };
}
