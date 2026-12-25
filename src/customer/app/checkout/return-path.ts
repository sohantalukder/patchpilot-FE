/** Where to go after checkout: a path on this app only, so the link can't send anyone elsewhere. */
export function returnPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  return raw;
}

/**
 * The link back to the console: a local path, or the same path on `consoleOrigin` when the checkout page runs on
 * another host (a dev tunnel). Only the path comes from the URL; the origin comes from the app's own config.
 */
export function backUrl(raw: string | null, consoleOrigin = ""): string {
  return consoleOrigin.replace(/\/+$/, "") + returnPath(raw);
}

/** Paddle's checkout URL plus the console page to come back to. */
export function withReturn(checkoutUrl: string, path: string): string {
  const url = new URL(checkoutUrl);
  url.searchParams.set("return", returnPath(path));
  return url.toString();
}
