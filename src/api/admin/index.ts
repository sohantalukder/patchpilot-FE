import { createClient } from "@connectrpc/connect";
import { SessionService } from "@sohantalukder/patchpilot-rpc/admin/v1";
import { StaffService } from "@sohantalukder/patchpilot-rpc/admin/v1/staff";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";

import { createTransport, type FetchLike } from "../transport";

export type { GetMeResponse as StaffMe } from "@sohantalukder/patchpilot-rpc/admin/v1";
export { StaffRole, type StaffMember } from "@sohantalukder/patchpilot-rpc/admin/v1/staff";

/** RPC clients for the staff admin API. Only the admin app may import this. */
export function createAdminApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: createClient(StatusService, transport),
    session: createClient(SessionService, transport),
    staff: createClient(StaffService, transport),
  };
}

export type AdminApi = ReturnType<typeof createAdminApi>;
