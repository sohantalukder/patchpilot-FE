const titles: Record<string, string> = {
  incidents: "Incidents",
  jobs: "Jobs",
  logs: "Logs",
  crashes: "Crashes",
  tickets: "Tickets",
  contact: "Contact requests",
  support: "Support access",
  finance: "Finance",
  audit: "Audit log",
  staff: "Staff roles",
};

/** The top bar's title for a staff console path: its sidebar section, or Overview. */
export function locationTitle(path: string): string {
  const section = path.split("/")[1] ?? "";
  return Object.hasOwn(titles, section) ? titles[section]! : "Overview";
}
