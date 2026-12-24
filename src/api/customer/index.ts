import { createClient } from "@connectrpc/connect";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";
import { SessionService } from "@sohantalukder/patchpilot-rpc/customer/v1";
import { ApiTokenService } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
import { AppService } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
import { DeploymentService } from "@sohantalukder/patchpilot-rpc/customer/v1/deployment";
import { OrganizationService } from "@sohantalukder/patchpilot-rpc/customer/v1/organization";

import { createTransport, type FetchLike } from "../transport";

export type { GetMeResponse as Me } from "@sohantalukder/patchpilot-rpc/customer/v1";
export type { ApiToken } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
export { Platform, UpdateStatus, type App, type Channel, type Release, type Runtime, type Update, type UpdateFile } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
export { DeploymentState, type Deployment, type DeploymentStep } from "@sohantalukder/patchpilot-rpc/customer/v1/deployment";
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
    deployments: createClient(DeploymentService, transport),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
