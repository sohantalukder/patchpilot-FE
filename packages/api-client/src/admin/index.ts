import { createApiClient } from "../client";
import type { paths } from "./schema.gen";

export type { paths, components } from "./schema.gen";

/**
 * Client for the staff admin API (contracts/admin.v1.yaml). Only the admin
 * app may import this entry point; customer and public apps must not.
 */
export function createAdminApiClient(baseUrl: string) {
  return createApiClient<paths>(baseUrl);
}
