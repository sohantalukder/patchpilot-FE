/** UTC dates as the API writes them (YYYY-MM-DD). */
export type Day = string;

/** The last `count` UTC days ending at `today`, oldest first. */
export function lastDays(count: number, today = new Date()): Day[] {
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Array.from({ length: count }, (_, i) => new Date(end - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

/** A short label for a UTC day, such as "Dec 24". */
export function dayLabel(day: Day): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
