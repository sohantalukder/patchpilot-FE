import { useId } from "react";

import type { ApiStatusState } from "./state";

export const statusCopy: Record<ApiStatusState, { label: string; detail: string; dot: string }> = {
  checking: { label: "Checking", detail: "Contacting the API.", dot: "bg-zinc-400" },
  ready: { label: "Operational", detail: "The API and its database are reachable.", dot: "bg-emerald-500" },
  not_ready: { label: "Degraded", detail: "The API responded, but one of its dependencies is unreachable.", dot: "bg-amber-500" },
  unreachable: { label: "Unreachable", detail: "The API did not respond. Check that it is running and that this app's API origin setting points to it.", dot: "bg-red-500" },
};

type Props = {
  service: string;
  state: ApiStatusState;
  checkedAt?: Date;
  onRetry?: () => void;
  retrying?: boolean;
};

/** API status details: state is conveyed by text, not colour alone. */
export function StatusIndicator({ service, state, checkedAt, onRetry, retrying = false }: Props) {
  const headingId = useId();
  const { label, detail, dot } = statusCopy[state];
  return (
    <section aria-labelledby={headingId} className="text-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-medium">
          {service}
        </h2>
        <p role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden className={`size-2 rounded-full ${dot}`} />
          {label}
        </p>
      </div>
      {state === "ready" ? null : <p className="mt-1.5 leading-5 text-muted-foreground">{detail}</p>}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          {checkedAt ? (
            <>
              Checked <time dateTime={checkedAt.toISOString()}>{checkedAt.toLocaleTimeString()}</time>
            </>
          ) : (
            "Not checked yet"
          )}
        </p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="min-h-6 cursor-pointer rounded px-1.5 font-medium whitespace-nowrap text-foreground underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {retrying ? "Checking…" : "Check again"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
