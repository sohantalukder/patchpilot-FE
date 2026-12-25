import { CircleAlert } from "lucide-react";

import { buttonClass } from "./buttons";

type Props = {
  /** What failed to load, e.g. "your organizations". */
  what: string;
  onRetry: () => void;
  retrying?: boolean;
};

/** Generic load failure with retry. Never shows the raw error, which can name internal hosts. */
export function LoadError({ what, onRetry, retrying = false }: Props) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-3 rounded-xl border bg-card p-4 shadow-xs">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-danger-soft text-destructive">
        <CircleAlert className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">We couldn&apos;t load {what}.</p>
        <p className="mt-0.5 text-sm text-muted-foreground">The API may be unavailable. Try again in a moment.</p>
      </div>
      <button type="button" onClick={onRetry} disabled={retrying} className={buttonClass.secondary}>
        {retrying ? "Trying…" : "Try again"}
      </button>
    </div>
  );
}
