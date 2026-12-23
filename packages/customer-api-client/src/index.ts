import createClient from "openapi-fetch";
import type { paths } from "./schema.gen";

export type { paths, components } from "./schema.gen";

/**
 * Creates a client for the customer API. Browsers call it through their own
 * origin (the dashboard's `/api` proxy), so cookies stay host-only.
 */
export function createCustomerApiClient(baseUrl: string) {
  return createClient<paths>({ baseUrl, credentials: "same-origin" });
}
