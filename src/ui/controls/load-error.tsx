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
    <div role="alert" className="rounded-lg border border-border bg-card p-6">
      <p className="font-medium">We couldn&apos;t load {what}.</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">The API may be unavailable. Try again in a moment.</p>
      <button type="button" onClick={onRetry} disabled={retrying} className={`mt-4 ${buttonClass.secondary}`}>
        {retrying ? "Trying…" : "Try again"}
      </button>
    </div>
  );
}
