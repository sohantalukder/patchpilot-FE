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
};

export async function getOrganization(orgId: string) {
  const res = await api.organizations.getOrganization({ organizationId: orgId });
  if (!res.organization) throw new Error("organization missing from response");
  return res.organization;
}

export async function listMembers(orgId: string) {
  return (await api.organizations.listMembers({ organizationId: orgId })).members;
}

export async function listInvitations(orgId: string) {
  return (await api.organizations.listInvitations({ organizationId: orgId })).invitations;
}

export async function listApiTokens(orgId: string) {
  return (await api.apiTokens.listApiTokens({ organizationId: orgId })).apiTokens;
}

export async function listApps(orgId: string) {
  return (await api.apps.listApps({ organizationId: orgId })).apps;
}

export async function getApp(orgId: string, appId: string) {
  const res = await api.apps.getApp({ organizationId: orgId, appId });
  if (!res.app) throw new Error("app missing from response");
  return res.app;
}

export async function listRuntimes(orgId: string, appId: string) {
  return (await api.apps.listRuntimes({ organizationId: orgId, appId })).runtimes;
}

export async function listReleases(orgId: string, appId: string) {
  return (await api.apps.listReleases({ organizationId: orgId, appId })).releases;
}
