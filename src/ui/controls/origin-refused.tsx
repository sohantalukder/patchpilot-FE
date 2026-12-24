/**
 * Shown when the API refuses the page's origin. The API answers only the
 * address the console is configured for, which blocks cross-site requests;
 * opening the console at another address (localhost vs 127.0.0.1, an old
 * domain) looks like this, not like an outage.
 */
export function OriginRefused() {
  return (
    <div role="alert" className="rounded-lg border border-warning bg-card p-6">
      <p className="font-medium">This address isn&apos;t accepted by the API.</p>
      <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
        The API only answers the address this console is configured for, to block requests from other sites. Open the console at
        that address and try again.
      </p>
    </div>
  );
}
