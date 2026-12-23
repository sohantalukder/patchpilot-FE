import createClient from "openapi-fetch";

/**
 * Shared client factory used by every role entry point. Browsers call the API
 * through their own origin (the app's `/api` proxy), so session cookies stay
 * host-only and are sent only to that origin.
 */
export function createApiClient<Paths extends {}>(baseUrl: string) {
  return createClient<Paths>({ baseUrl, credentials: "same-origin" });
}
