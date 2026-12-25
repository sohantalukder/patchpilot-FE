/** Class names for the console's ruled lists: the frame, its column header, a row, and native selects. */
export const listStyle = {
  frame: "divide-y overflow-hidden rounded-xl border bg-card shadow-xs",
  head: "hidden h-9 items-center gap-4 bg-muted/50 px-4 text-xs font-medium text-muted-foreground md:grid",
  row: "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:grid md:items-center",
  select: "h-9 rounded-md border border-input bg-background px-2.5 shadow-xs text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-60",
  panel: "rounded-xl border bg-card p-5 shadow-xs sm:p-6",
};
