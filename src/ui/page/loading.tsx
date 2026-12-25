import { Skeleton } from "../components/skeleton";
import { panelClass } from "./section";

type Props = {
  /** Announced to screen readers, e.g. "Loading apps…". */
  label: string;
  /** Placeholder shape: list rows, a card grid, or a short text block. */
  shape?: "rows" | "cards" | "text";
  count?: number;
};

/** Busy state with shimmer placeholders that keep the layout steady; the label is for assistive tech. */
export function Loading({ label, shape = "rows", count = 3 }: Props) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {shape === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <div key={i} className={`space-y-4 p-5 ${panelClass}`}>
              <Skeleton className="size-10 rounded-lg" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : shape === "text" ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-2/5" />
        </div>
      ) : (
        <div className={`divide-y overflow-hidden ${panelClass}`}>
          {items.map((i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3 w-1/5" />
              </div>
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
