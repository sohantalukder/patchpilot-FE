import { createClient } from "@connectrpc/connect";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";

import { createTransport, type FetchLike } from "../transport";

/** RPC clients for the customer API. Only the customer app may import this. */
export function createCustomerApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: createClient(StatusService, transport),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
