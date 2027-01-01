import { createClient } from "@connectrpc/connect";
import { Status } from "@sohantalukder/patchpilot-rpc/common/v1";
import { Session } from "@sohantalukder/patchpilot-rpc/customer/v1";
import { Analytics } from "@sohantalukder/patchpilot-rpc/customer/v1/analytics";
import { ApiTokens } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
import { Apps } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
import { Billing } from "@sohantalukder/patchpilot-rpc/customer/v1/billing";
import { Data } from "@sohantalukder/patchpilot-rpc/customer/v1/data";
import { Deployments } from "@sohantalukder/patchpilot-rpc/customer/v1/deployment";
import { EmailAlerts } from "@sohantalukder/patchpilot-rpc/customer/v1/email_alerts";
import { Exports } from "@sohantalukder/patchpilot-rpc/customer/v1/export";
import { Monitoring } from "@sohantalukder/patchpilot-rpc/customer/v1/monitoring";
import { Organizations } from "@sohantalukder/patchpilot-rpc/customer/v1/organization";
import { Store } from "@sohantalukder/patchpilot-rpc/customer/v1/store";
import { Support } from "@sohantalukder/patchpilot-rpc/customer/v1/support";
import { Tickets } from "@sohantalukder/patchpilot-rpc/customer/v1/tickets";
import { Webhooks } from "@sohantalukder/patchpilot-rpc/customer/v1/webhooks";

import { dataClient } from "../data-client";
import { createTransport, type FetchLike } from "../transport";

export type { GetMeData as Me } from "@sohantalukder/patchpilot-rpc/customer/v1";
export type { ApiToken } from "@sohantalukder/patchpilot-rpc/customer/v1/api_token";
export { Framework, Platform, UpdateStatus, type App, type Channel, type Release, type Runtime, type SigningKey, type SigningRoot, type Update, type UpdateFile } from "@sohantalukder/patchpilot-rpc/customer/v1/app";
export type { DeviceEvent, DimensionPoint, ErrorPoint, FunnelPoint, GetAppInsightsData, GetAppUsageData, GetUpdateHealthData, ProblemCount, ProblemDevice, ReachPoint, RuntimeInfo, RuntimePoint, SilentApp, UsagePoint } from "@sohantalukder/patchpilot-rpc/customer/v1/analytics";
export type { BuildSize, CodeMapping, FunctionTime, ProfileFrame, ProfileInfo, ProfileSample, UserFeedback, Replay, ReplaySegment, SessionError, MetricName, SizePart, CodeSettingsData, Commit, ErrorException, EventFile, GetIssueCodeData, IssueLink, SuspectCommit, Tracker, ErrorStep, ErrorThread, FrameInfo, Frames, Issue, IssueActivityEntry, IssueFilter, IssueTagValue, EventGrouping, IssueViewer, IssueEvent, LogRecord, Dashboard, DashboardWidget, GetReleaseHealthData, ReleaseHealth, ReleaseHealthDay, ReleaseHealthIssue, ReleaseHealthUpdate, VitalCall, VitalScreen, VitalStart, ViewNode, IssueMonitorRule, MetricMonitorRule, Monitor, MonitorFields, MonitorFiring, MonitorTarget, PausedDeployment, ExploreGroup, ExplorePoint, ExploreSpec, MonitoredInstallation, SavedExploreQuery, TraceError, TraceSpan, MonitoringSetup, Screenshot, ScreenshotMask, SourceContext, StackFrame, SymbolFileInfo, TimelineEntry, VersionCount } from "@sohantalukder/patchpilot-rpc/customer/v1/monitoring";
export type { SupportGrant } from "@sohantalukder/patchpilot-rpc/customer/v1/support";
export type { AttachmentUpload, Ticket, TicketAttachment, TicketMessage, TicketSummary } from "@sohantalukder/patchpilot-rpc/customer/v1/tickets";
export type { SlackChannel, Webhook, WebhookDelivery } from "@sohantalukder/patchpilot-rpc/customer/v1/webhooks";
export type { AppActivations, DailyActivations, GetBillingData, GetUsageData, Invoice, Plan, Subscription, Usage } from "@sohantalukder/patchpilot-rpc/customer/v1/billing";
export { DeploymentState, DeploymentTrack, type Deployment, type DeploymentHold, type DeploymentStep, type Guardrail } from "@sohantalukder/patchpilot-rpc/customer/v1/deployment";
export { DataRevisionStatus, type DataConfigEntry, type DataResource, type DataRevision, type DataRevisionResource, type DataSchema, type DataScreen, type GetRevisionData } from "@sohantalukder/patchpilot-rpc/customer/v1/data";
export type { StoreAction, StoreActionInput, StoreConnection, StoreRelease } from "@sohantalukder/patchpilot-rpc/customer/v1/store";
export { Role, type AuditEvent, type Invitation, type Member, type Organization } from "@sohantalukder/patchpilot-rpc/customer/v1/organization";

/** RPC clients for the customer API. Only the customer app may import this. */
export function createCustomerApi(baseUrl = "/api", fetchImpl?: FetchLike) {
  const transport = createTransport(baseUrl, fetchImpl);
  return {
    status: dataClient(createClient(Status, transport)),
    session: dataClient(createClient(Session, transport)),
    organizations: dataClient(createClient(Organizations, transport)),
    apiTokens: dataClient(createClient(ApiTokens, transport)),
    apps: dataClient(createClient(Apps, transport)),
    deployments: dataClient(createClient(Deployments, transport)),
    analytics: dataClient(createClient(Analytics, transport)),
    billing: dataClient(createClient(Billing, transport)),
    support: dataClient(createClient(Support, transport)),
    tickets: dataClient(createClient(Tickets, transport)),
    exports: dataClient(createClient(Exports, transport)),
    webhooks: dataClient(createClient(Webhooks, transport)),
    emailAlerts: dataClient(createClient(EmailAlerts, transport)),
    monitoring: dataClient(createClient(Monitoring, transport)),
    data: dataClient(createClient(Data, transport)),
    store: dataClient(createClient(Store, transport)),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
