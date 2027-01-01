import Link from "next/link";

import { routes } from "../../../../../routes";

/** The Stability tab's screens, as links under its page headers. */
export function StabilityNav({ orgId, appId, current }: { orgId: string; appId: string; current: "issues" | "releases" | "performance" | "sizes" | "replays" | "feedback" | "logs" | "explore" | "dashboards" | "monitors" | "installations" }) {
  const link = (href: string, label: string, here: boolean) => (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`inline-flex min-h-8 items-center rounded-md px-2.5 text-sm whitespace-nowrap ${here ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Stability" className="inline-flex max-w-full flex-wrap gap-0.5 rounded-lg bg-muted p-0.5">
      {link(routes.appStability(orgId, appId), "Issues", current === "issues")}
      {link(routes.appReleaseHealth(orgId, appId), "Releases", current === "releases")}
      {link(routes.appPerformance(orgId, appId), "Performance", current === "performance")}
      {link(routes.appSizes(orgId, appId), "Sizes", current === "sizes")}
      {link(routes.appReplays(orgId, appId), "Replays", current === "replays")}
      {link(routes.appFeedback(orgId, appId), "Feedback", current === "feedback")}
      {link(routes.appLogs(orgId, appId), "Logs", current === "logs")}
      {link(routes.appExplore(orgId, appId), "Explore", current === "explore")}
      {link(routes.appDashboards(orgId, appId), "Dashboards", current === "dashboards")}
      {link(routes.appMonitors(orgId, appId), "Monitors", current === "monitors")}
      {link(routes.appInstallations(orgId, appId), "Sessions and devices", current === "installations")}
    </nav>
  );
}
