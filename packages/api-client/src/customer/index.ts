import { createApiClient } from "../client";
import type { paths } from "./schema.gen";

export type { paths, components } from "./schema.gen";

/** Client for the customer API (contracts/customer.v1.yaml). */
export function createCustomerApiClient(baseUrl: string) {
  return createApiClient<paths>(baseUrl);
}
