/** Where a report comes from: the customer console, the staff console or the public site. */
export type App = "customer" | "admin" | "web";

type Report = { app: App; source: "browser" | "next-server"; message: string; stack?: string; url?: string; release?: string; requestId?: string };

/** At most this many reports leave one page load, so an error loop can't flood the API. */
const maxPerPage = 10;
let sent = 0;

/** The message and stack of anything thrown. */
export function describe(error: unknown): { message: string; stack: string } {
  if (error instanceof Error) return { message: `${error.name}: ${error.message}`.slice(0, 4096), stack: (error.stack ?? "").slice(0, 32768) };
  try {
    return { message: `Non-error thrown: ${JSON.stringify(error)}`.slice(0, 4096), stack: "" };
  } catch {
    return { message: `Non-error thrown: ${String(error)}`.slice(0, 4096), stack: "" };
  }
}

/**
 * Sends one browser error to the app's own origin (ADR-0022): `/api/v1/client-errors` in the consoles, the site's
 * `/api/client-errors` route on the public site. Never throws and never retries; the page path goes without its query.
 */
export function reportBrowserError(app: App, endpoint: string, error: unknown, requestId?: string): void {
  if (typeof window === "undefined" || sent >= maxPerPage) return;
  sent++;
  const { message, stack } = describe(error);
  const body: Report = { app, source: "browser", message, stack, url: window.location.pathname, release: process.env.NEXT_PUBLIC_RELEASE ?? "dev", requestId };
  try {
    void fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true, credentials: "same-origin" }).catch(() => {});
  } catch {
    // Reporting must never break the page.
  }
}

/** Reports window errors and unhandled promise rejections; call once from instrumentation-client.ts. */
export function installBrowserReporter(app: App, endpoint: string, requestId?: () => string): void {
  window.addEventListener("error", (e) => reportBrowserError(app, endpoint, e.error ?? e.message, requestId?.()));
  window.addEventListener("unhandledrejection", (e) => reportBrowserError(app, endpoint, e.reason, requestId?.()));
}

/**
 * Sends a Next.js server render error from instrumentation.ts straight to the API (server to server, no Origin).
 * apiOrigin unset (the site without an API) drops it.
 */
export async function reportServerError(app: App, apiOrigin: string | undefined, error: unknown, path: string): Promise<void> {
  if (!apiOrigin) return;
  const { message, stack } = describe(error);
  const digest = typeof error === "object" && error !== null && "digest" in error ? ` (digest ${String((error as { digest: unknown }).digest)})` : "";
  const body: Report = { app, source: "next-server", message: (message + digest).slice(0, 4096), stack, url: path.split("?")[0], release: process.env.NEXT_PUBLIC_RELEASE ?? "dev" };
  try {
    await fetch(`${apiOrigin}/v1/client-errors`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(2000) });
  } catch {
    // The API being down must not turn one error into two.
  }
}

/** Test hook: forget how many reports this page sent. */
export function resetForTest(): void {
  sent = 0;
}
