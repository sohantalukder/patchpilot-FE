import { createClient } from "@connectrpc/connect";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";

import { createTransport, type FetchLike } from "../transport";

/** RPC clients for the staff admin API. Only the admin app may import this. */
export function createAdminApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: createClient(StatusService, transport),
  };
}

export type AdminApi = ReturnType<typeof createAdminApi>;
