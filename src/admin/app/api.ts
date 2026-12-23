import { createAdminApi } from "@patchpilot/api/admin";

/** The staff API client for this app, over the same-origin /api proxy. */
export const api = createAdminApi();
