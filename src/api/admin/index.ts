import { createClient } from "@connectrpc/connect";
import { Session } from "@sohantalukder/patchpilot-rpc/admin/v1";
import { Audit } from "@sohantalukder/patchpilot-rpc/admin/v1/audit";
import { ContactRequests } from "@sohantalukder/patchpilot-rpc/admin/v1/contact";
import { Debug } from "@sohantalukder/patchpilot-rpc/admin/v1/debug";
import { Finance } from "@sohantalukder/patchpilot-rpc/admin/v1/finance";
import { Incidents } from "@sohantalukder/patchpilot-rpc/admin/v1/incidents";
import { Jobs } from "@sohantalukder/patchpilot-rpc/admin/v1/jobs";
import { Operations } from "@sohantalukder/patchpilot-rpc/admin/v1/operations";
import { Staff } from "@sohantalukder/patchpilot-rpc/admin/v1/staff";
import { Support } from "@sohantalukder/patchpilot-rpc/admin/v1/support";
import { Tickets } from "@sohantalukder/patchpilot-rpc/admin/v1/tickets";
import { Status } from "@sohantalukder/patchpilot-rpc/common/v1";

import { dataClient } from "../data-client";
import { createTransport, type FetchLike } from "../transport";

export type { GetMeData as StaffMe } from "@sohantalukder/patchpilot-rpc/admin/v1";
export type { Adjustment, BillingEvent, GetFinanceOverviewData, PlanVersion, SubscriptionState } from "@sohantalukder/patchpilot-rpc/admin/v1/finance";
export type { StaffAuditEvent } from "@sohantalukder/patchpilot-rpc/admin/v1/audit";
export type { ContactReply, ContactRequestSummary, GetContactRequestData } from "@sohantalukder/patchpilot-rpc/admin/v1/contact";
export type { FailedJob } from "@sohantalukder/patchpilot-rpc/admin/v1/jobs";
export type { Crash, CrashGroup, GetRequestData, RequestSummary } from "@sohantalukder/patchpilot-rpc/admin/v1/debug";
export type { DeploymentHold } from "@sohantalukder/patchpilot-rpc/admin/v1/incidents";
export type { PlatformDay } from "@sohantalukder/patchpilot-rpc/admin/v1/operations";
export type { GetSupportViewData, SupportGrant } from "@sohantalukder/patchpilot-rpc/admin/v1/support";
export type { GetTicketData as StaffTicketThread, SupportPerson, TicketMessage as StaffTicketMessage, TicketSummary as StaffTicket } from "@sohantalukder/patchpilot-rpc/admin/v1/tickets";
export { StaffRole, type StaffMember } from "@sohantalukder/patchpilot-rpc/admin/v1/staff";

/** RPC clients for the staff admin API. Only the admin app may import this. */
export function createAdminApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: dataClient(createClient(Status, transport)),
    session: dataClient(createClient(Session, transport)),
    staff: dataClient(createClient(Staff, transport)),
    operations: dataClient(createClient(Operations, transport)),
    finance: dataClient(createClient(Finance, transport)),
    support: dataClient(createClient(Support, transport)),
    incidents: dataClient(createClient(Incidents, transport)),
    audit: dataClient(createClient(Audit, transport)),
    jobs: dataClient(createClient(Jobs, transport)),
    debug: dataClient(createClient(Debug, transport)),
    tickets: dataClient(createClient(Tickets, transport)),
    contact: dataClient(createClient(ContactRequests, transport)),
  };
}

export type AdminApi = ReturnType<typeof createAdminApi>;
