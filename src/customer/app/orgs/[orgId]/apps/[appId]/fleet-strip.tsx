"use client";

import type { Deployment } from "@patchpilot/api/customer";
import { DailyColumns, dayLabel } from "@patchpilot/ui/charts";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading, panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { formatDateTime } from "../../../../dates";
import { routes } from "../../../../routes";
import { compact } from "../../overview-rules";
import { getAppUsage, getUsage, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { coverage, weekChange } from "./overview-metrics";
import { dailyTotals, latestDay } from "./usage-rules";

const DAYS = 30;

/**
 * The fleet in one row (ADR-0017): active installations with their change and platform split, how much of the fleet
 * the live rollouts reach, and this month's billed activations; the daily chart sits under it.
 */
export function FleetStrip({ orgId, appId, deployments }: { orgId: string; appId: string; deployments: Deployment[] }) {
  const usage = useQuery({ queryKey: orgKeys.usage(orgId, appId, DAYS), queryFn: () => getAppUsage(orgId, appId, DAYS) });
  const month = useQuery({ queryKey: orgKeys.usageSummary(orgId), queryFn: () => getUsage(orgId) });
  if (usage.isError) return <LoadError what="usage" onRetry={() => void usage.refetch()} retrying={usage.isFetching} />;
  if (usage.isPending) return <Loading label="Loading usage…" shape="rows" />;

  const points = usage.data.points;
  const latest = latestDay(points);
  const activations = month.data?.byApp.find((a) => a.appId === appId)?.activations ?? 0n;
  const updated = formatDateTime(usage.data.computeTime);
  const kept = usage.data.retainedDays > 0 && usage.data.retainedDays < DAYS ? usage.data.retainedDays : undefined;
  if (!latest) {
    return (
      <div className={`${panelClass} grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]`}>
        <div>
          <p className="font-medium">No device reports yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Installations and coverage appear after the app&apos;s next update check, from builds embedded with telemetry on.</p>
        </div>
        <CliCommand command="patchpilot embed --telemetry --platform android --delivery-url <url>" />
      </div>
    );
  }
  const change = weekChange(points, latest);
  const reach = coverage(latest, deployments);
  const share = (n: number) => (latest.total ? Math.round((n / latest.total) * 100) : 0);
  return (
    <div className={panelClass}>
      <dl className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Figure label="Active installations" value={latest.total.toLocaleString("en-US")} trend={change} note={`${dayLabel(latest.day)} (UTC) · Android ${share(latest.android)}% · iOS ${share(latest.ios)}%`} />
        <Figure label="Update coverage" value={reach === undefined ? "—" : `${reach}%`} note={reach === undefined ? "Nothing live; devices run the store build" : "of installations run a live update"} />
        <Figure label="Activations this month" value={compact(activations)} note="Billed once per installation and update" />
      </dl>
      <div className="border-t px-5 py-4">
        <DailyColumns partial points={dailyTotals(points, DAYS)} unit={["installation", "installations"]} label={`Active installations per day, last ${DAYS} days`} />
        <p className="mt-2 text-xs text-muted-foreground">
          Active installations per day.{kept ? ` Your plan shows the last ${kept} days.` : ""}
          {updated ? (
            <>
              {" "}
              Updated <time dateTime={updated.iso}>{updated.text}</time>.
            </>
          ) : null}{" "}
          <Link href={routes.appInsights(orgId, appId)} className="font-medium text-foreground underline-offset-4 hover:underline">
            Open Insights
          </Link>
        </p>
      </div>
    </div>
  );
}

function Figure({ label, value, trend, note }: { label: string; value: ReactNode; trend?: number; note: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1">
        <span className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
          {trend !== undefined ? (
            <span className={`text-xs tabular-nums ${trend >= 0 ? "text-success" : "text-warning"}`}>
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}%<span className="sr-only"> compared with a week earlier</span>
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
      </dd>
    </div>
  );
}
