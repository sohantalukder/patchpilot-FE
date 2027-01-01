const seg = encodeURIComponent;

/** Console paths, built in one place so links and the header tabs' active state agree. */
export const routes = {
  home: "/",
  org: (orgId: string) => `/orgs/${seg(orgId)}`,
  members: (orgId: string) => `/orgs/${seg(orgId)}/settings/members`,
  tokens: (orgId: string) => `/orgs/${seg(orgId)}/tokens`,
  settings: (orgId: string) => `/orgs/${seg(orgId)}/settings`,
  settingsAccount: (orgId: string) => `/orgs/${seg(orgId)}/settings/account`,
  settingsSecurity: (orgId: string) => `/orgs/${seg(orgId)}/settings/security`,
  settingsWebhooks: (orgId: string) => `/orgs/${seg(orgId)}/settings/webhooks`,
  settingsNotifications: (orgId: string) => `/orgs/${seg(orgId)}/settings/notifications`,
  settingsSupport: (orgId: string) => `/orgs/${seg(orgId)}/settings/support-access`,
  settingsExport: (orgId: string) => `/orgs/${seg(orgId)}/settings/export`,
  activity: (orgId: string) => `/orgs/${seg(orgId)}/activity`,
  billing: (orgId: string) => `/orgs/${seg(orgId)}/settings/billing`,
  support: (orgId: string) => `/orgs/${seg(orgId)}/support`,
  newTicket: (orgId: string) => `/orgs/${seg(orgId)}/support/new`,
  ticket: (orgId: string, number: number) => `/orgs/${seg(orgId)}/support/${number}`,
  app: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}`,
  appInsights: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/insights`,
  appDeployments: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/deployments`,
  appUpdates: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/updates`,
  appReleases: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/releases`,
  appRuntimes: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/runtimes`,
  appData: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/data`,
  appStore: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/store`,
  appStability: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/stability`,
  appIssue: (orgId: string, appId: string, number: number) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/stability/issues/${number}`,
  appLogs: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/stability/logs`,
  appInstallations: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/stability/installations`,
  appInstallation: (orgId: string, appId: string, installation: string) =>
    `/orgs/${seg(orgId)}/apps/${seg(appId)}/stability/installations/${seg(installation)}`,
  appKeys: (orgId: string, appId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/keys`,
  update: (orgId: string, appId: string, updateId: string) => `/orgs/${seg(orgId)}/apps/${seg(appId)}/updates/${seg(updateId)}`,
  deployment: (orgId: string, appId: string, deploymentId: string) =>
    `/orgs/${seg(orgId)}/apps/${seg(appId)}/deployments/${seg(deploymentId)}`,
};
