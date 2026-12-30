/** Series colors for the Insights charts, in order; "Other" lines use var(--chart-muted). */
export const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

/** A series' color: muted for the "Other" line, otherwise the i-th color. */
export const colorOf = (key: string, i: number) => (key === "other" ? "var(--chart-muted)" : colors[i % colors.length]!);
