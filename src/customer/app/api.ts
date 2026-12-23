import { createCustomerApi } from "@patchpilot/api/customer";

/** The customer API client for this app, over the same-origin /api proxy. */
export const api = createCustomerApi();
