import { TriangleAlert } from "lucide-react";

/**
 * Shown when the API refuses the page's origin. The API answers only the
 * address the console is configured for, which blocks cross-site requests;
 * opening the console at another address (localhost vs 127.0.0.1, an old
 * domain) looks like this, not like an outage.
 */
export function OriginRefused() {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-xs">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-warning-soft text-warning">
        <TriangleAlert className="size-4" />
      </span>
      <div>
        <p className="text-sm font-medium">This address isn&apos;t accepted by the API.</p>
        <p className="mt-0.5 max-w-prose text-sm text-muted-foreground">
          The API only answers the address this console is configured for, to block requests from other sites. Open the console at
          that address and try again.
        </p>
      </div>
    </div>
  );
}
