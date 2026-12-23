import { useId } from "react";

import type { ApiStatusState } from "./state";
import { StatusIcon } from "./status-icon";

const copy: Record<ApiStatusState, { label: string; detail: string; tone: string }> = {
  checking: { label: "Checking", detail: "Contacting the API.", tone: "text-muted-foreground" },
  ready: { label: "Operational", detail: "The API and its database are reachable.", tone: "text-success" },
  not_ready: { label: "Degraded", detail: "The API responded, but one of its dependencies is unreachable.", tone: "text-warning" },
  unreachable: { label: "Unreachable", detail: "The API did not respond. Check that it is running and that this app's API origin setting points to it.", tone: "text-destructive" },
};

type Props = {
  service: string;
  state: ApiStatusState;
  checkedAt?: Date;
  onRetry?: () => void;
  retrying?: boolean;
};

/** Presentational status card: state is conveyed by text and icon, not colour alone. */
export function StatusIndicator({ service, state, checkedAt, onRetry, retrying = false }: Props) {
  const headingId = useId();
  const { label, detail, tone } = copy[state];
  return (
    <section aria-labelledby={headingId} className="rounded-lg border border-border bg-card p-6 text-card-foreground">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id={headingId} className="font-heading text-lg font-semibold">
          {service}
        </h2>
        <p role="status" aria-live="polite" className={`inline-flex items-center gap-2 rounded-full border border-current px-3 py-1 text-sm font-medium ${tone}`}>
          <StatusIcon state={state} />
          {label}
        </p>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {checkedAt ? (
            <>
              Last checked <time dateTime={checkedAt.toISOString()}>{checkedAt.toLocaleTimeString()}</time>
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
            className="min-h-11 cursor-pointer rounded-md border border-border px-4 text-sm font-medium transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            {retrying ? "Checking…" : "Check again"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
