import { createClient } from "@connectrpc/connect";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";
import { SessionService } from "@sohantalukder/patchpilot-rpc/customer/v1";
import { ApiTokenService } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
import { AppService } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
import { OrganizationService } from "@sohantalukder/patchpilot-rpc/customer/v1/organization";

import { createTransport, type FetchLike } from "../transport";

export type { GetMeResponse as Me } from "@sohantalukder/patchpilot-rpc/customer/v1";
export type { ApiToken } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
export { Platform, type App, type Channel, type Release, type Runtime } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
export { Role, type Invitation, type Member, type Organization } from "@sohantalukder/patchpilot-rpc/customer/v1/organization";

/** RPC clients for the customer API. Only the customer app may import this. */
export function createCustomerApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: createClient(StatusService, transport),
    session: createClient(SessionService, transport),
    organizations: createClient(OrganizationService, transport),
    apiTokens: createClient(ApiTokenService, transport),
    apps: createClient(AppService, transport),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
