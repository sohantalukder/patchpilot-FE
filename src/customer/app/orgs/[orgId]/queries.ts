import { api } from "../../api";

/** Query keys for one organization's data; all start with the organization so they can be dropped together. */
export const orgKeys = {
  organization: (orgId: string) => ["org", orgId, "organization"] as const,
  members: (orgId: string) => ["org", orgId, "members"] as const,
  invitations: (orgId: string) => ["org", orgId, "invitations"] as const,
  apiTokens: (orgId: string) => ["org", orgId, "api-tokens"] as const,
  apps: (orgId: string) => ["org", orgId, "apps"] as const,
  app: (orgId: string, appId: string) => ["org", orgId, "app", appId] as const,
  runtimes: (orgId: string, appId: string) => ["org", orgId, "app", appId, "runtimes"] as const,
  releases: (orgId: string, appId: string) => ["org", orgId, "app", appId, "releases"] as const,
  roots: (orgId: string, appId: string) => ["org", orgId, "app", appId, "roots"] as const,
  updates: (orgId: string, appId: string) => ["org", orgId, "app", appId, "updates"] as const,
  update: (orgId: string, appId: string, updateId: string) => ["org", orgId, "app", appId, "update", updateId] as const,
  deployments: (orgId: string, appId: string) => ["org", orgId, "app", appId, "deployments"] as const,
  deployment: (orgId: string, appId: string, id: string) => ["org", orgId, "app", appId, "deployment", id] as const,
  dataSchemas: (orgId: string, appId: string) => ["org", orgId, "app", appId, "data", "schemas"] as const,
  dataRevisions: (orgId: string, appId: string) => ["org", orgId, "app", appId, "data", "revisions"] as const,
  dataRevision: (orgId: string, appId: string, number: number) => ["org", orgId, "app", appId, "data", "revisions", number] as const,
  dataResources: (orgId: string, appId: string) => ["org", orgId, "app", appId, "data", "resources"] as const,
  storeReleases: (orgId: string, appId: string) => ["org", orgId, "app", appId, "store", "releases"] as const,
  storeConnections: (orgId: string, appId: string) => ["org", orgId, "app", appId, "store", "connections"] as const,
  monitoringSetup: (orgId: string, appId: string) => ["org", orgId, "app", appId, "monitoring", "setup"] as const,
  issues: (orgId: string, appId: string) => ["org", orgId, "app", appId, "monitoring", "issues"] as const,
  issue: (orgId: string, appId: string, number: number) => ["org", orgId, "app", appId, "monitoring", "issues", number] as const,
  monitoredInstallations: (orgId: string, appId: string) => ["org", orgId, "app", appId, "monitoring", "installations"] as const,
  monitoredInstallation: (orgId: string, appId: string, installation: string) => ["org", orgId, "app", appId, "monitoring", "installations", installation] as const,
  symbolFiles: (orgId: string, appId: string) => ["org", orgId, "app", appId, "monitoring", "symbols"] as const,
  storeActions: (orgId: string, appId: string) => ["org", orgId, "app", appId, "store", "actions"] as const,
  usage: (orgId: string, appId: string, days: number) => ["org", orgId, "app", appId, "usage", days] as const,
  insights: (orgId: string, appId: string, days: number) => ["org", orgId, "app", appId, "insights", days] as const,
  updateHealth: (orgId: string, appId: string, updateId: string) => ["org", orgId, "app", appId, "update", updateId, "health"] as const,
  updateProblems: (orgId: string, appId: string, updateId: string) => ["org", orgId, "app", appId, "update", updateId, "problems"] as const,
  installation: (orgId: string, appId: string, installationId: string) => ["org", orgId, "app", appId, "installation", installationId] as const,
  billing: (orgId: string) => ["org", orgId, "billing"] as const,
  usageSummary: (orgId: string) => ["org", orgId, "usage-summary"] as const,
  silentApps: (orgId: string) => ["org", orgId, "silent-apps"] as const,
  plans: (orgId: string) => ["org", orgId, "plans"] as const,
  supportGrants: (orgId: string) => ["org", orgId, "support-grants"] as const,
  activity: (orgId: string) => ["org", orgId, "activity"] as const,
  tickets: (orgId: string) => ["org", orgId, "tickets"] as const,
  ticket: (orgId: string, number: number) => ["org", orgId, "tickets", number] as const,
  webhooks: (orgId: string) => ["org", orgId, "webhooks"] as const,
  webhookDeliveries: (orgId: string, webhookId: string) => ["org", orgId, "webhooks", webhookId, "deliveries"] as const,
};

export async function getOrganization(orgId: string) {
  const res = await api.organizations.getOrganization({ organizationId: orgId });
  if (!res.organization) throw new Error("organization missing from response");
  return res.organization;
}

export async function listMembers(orgId: string) {
  // shortcut: first 200 only (the API max); page through if an org outgrows it.
  return (await api.organizations.listMembers({ organizationId: orgId, pageSize: 200 })).members;
}

/** The organization's live apps; apps waiting to be deleted (owners' lists include them) are left out. */
export async function listApps(orgId: string) {
  // shortcut: first 200 only (the API max); page through if an org outgrows it.
  return (await api.apps.listApps({ organizationId: orgId, pageSize: 200 })).apps.filter((a) => a.deleteTime === undefined);
}

export async function getApp(orgId: string, appId: string) {
  const res = await api.apps.getApp({ organizationId: orgId, appId });
  if (!res.app) throw new Error("app missing from response");
  return res.app;
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listRuntimes(orgId: string, appId: string) {
  return (await api.apps.listRuntimes({ organizationId: orgId, appId, pageSize: 200 })).runtimes;
}

export async function listRoots(orgId: string, appId: string) {
  return (await api.apps.listRoots({ organizationId: orgId, appId })).roots;
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listReleases(orgId: string, appId: string) {
  return (await api.apps.listReleases({ organizationId: orgId, appId, pageSize: 200 })).releases;
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listUpdates(orgId: string, appId: string) {
  return (await api.apps.listUpdates({ organizationId: orgId, appId, pageSize: 200 })).updates;
}

export async function getUpdate(orgId: string, appId: string, updateId: string) {
  const res = await api.apps.getUpdate({ organizationId: orgId, appId, updateId });
  if (!res.update) throw new Error("update missing from response");
  return { update: res.update, files: res.files };
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listDeployments(orgId: string, appId: string) {
  return (await api.deployments.listDeployments({ organizationId: orgId, appId, pageSize: 200 })).deployments;
}

export async function getDeployment(orgId: string, appId: string, deploymentId: string) {
  const res = await api.deployments.getDeployment({ organizationId: orgId, appId, deploymentId });
  if (!res.deployment) throw new Error("deployment missing from response");
  return { deployment: res.deployment, steps: res.steps, approvalRequest: res.approvalRequest };
}

export async function getAppUsage(orgId: string, appId: string, days: number) {
  return api.analytics.getAppUsage({ organizationId: orgId, appId, days });
}

export async function getAppInsights(orgId: string, appId: string, days: number) {
  return api.analytics.getAppInsights({ organizationId: orgId, appId, days });
}

export async function getUpdateProblems(orgId: string, appId: string, updateId: string) {
  return api.analytics.getUpdateProblems({ organizationId: orgId, appId, updateId });
}

export async function listProblemDevices(orgId: string, appId: string, updateId: string, problem: string, prefix: string, pageSize: number, pageToken: string) {
  return api.analytics.listProblemDevices({ organizationId: orgId, appId, updateId, problem, installationPrefix: prefix, pageSize, pageToken });
}

export async function getInstallationTimeline(orgId: string, appId: string, installationId: string) {
  return api.analytics.getInstallationTimeline({ organizationId: orgId, appId, installationId });
}

export async function deleteInstallationData(orgId: string, appId: string, installationId: string) {
  return api.analytics.deleteInstallationData({ organizationId: orgId, appId, installationId });
}

export async function getUpdateHealth(orgId: string, appId: string, updateId: string) {
  return api.analytics.getUpdateHealth({ organizationId: orgId, appId, updateId });
}

export async function getBilling(orgId: string) {
  return api.billing.getBilling({ organizationId: orgId });
}

export async function listPlans(orgId: string) {
  return (await api.billing.listPlans({ organizationId: orgId })).plans;
}

export async function listSilentApps(orgId: string) {
  return (await api.analytics.listSilentApps({ organizationId: orgId })).apps;
}

export async function getUsage(orgId: string) {
  return api.billing.getUsage({ organizationId: orgId });
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listDataSchemas(orgId: string, appId: string) {
  return (await api.data.listSchemas({ organizationId: orgId, appId, pageSize: 200 })).schemas;
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listDataRevisions(orgId: string, appId: string) {
  return (await api.data.listRevisions({ organizationId: orgId, appId, pageSize: 200 })).revisions;
}

export async function getDataRevision(orgId: string, appId: string, number: number) {
  return api.data.getRevision({ organizationId: orgId, appId, number });
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listDataResources(orgId: string, appId: string) {
  return (await api.data.listResources({ organizationId: orgId, appId, pageSize: 200 })).resources;
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listStoreReleases(orgId: string, appId: string) {
  return (await api.store.listStoreReleases({ organizationId: orgId, appId, pageSize: 200 })).releases;
}

export async function listStoreConnections(orgId: string, appId: string) {
  return api.store.listStoreConnections({ organizationId: orgId, appId });
}

// shortcut: first 200 only (the API max); page through if an app outgrows it.
export async function listStoreActions(orgId: string, appId: string) {
  return (await api.store.listStoreActions({ organizationId: orgId, appId, pageSize: 200 })).actions;
}
