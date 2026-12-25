"use client";

import { BarList, DailyColumns, dayLabel } from "@patchpilot/ui/charts";
import { EmptyState, Loading, Section, Stat, panelClass } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatDateTime } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { getAppUsage, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { shortId } from "./update-status";
import { dailyTotals, latestDay } from "./usage-rules";

const DAYS = 30;
const TOP_UPDATES = 5;

/** Active installations per day and what they ran on the latest reported day (ADR-0017). */
export function UsageSection({ orgId, appId }: { orgId: string; appId: string }) {
  const q = useQuery({ queryKey: orgKeys.usage(orgId, appId, DAYS), queryFn: () => getAppUsage(orgId, appId, DAYS) });
  useEndSessionOnUnauthenticated(q.error);
  const updated = formatDateTime(q.data?.computeTime);

  return (
    <Section
      id="usage"
      title="Usage"
      description={
        <>
          Installations that started the app each UTC day, from devices with telemetry on. One installation counts once a day; a reinstall counts as new.
          {updated ? (
            <>
              {" "}
              Updated <time dateTime={updated.iso}>{updated.text}</time>.
            </>
          ) : null}
        </>
      }
    >
      {q.isError ? (
        <LoadError what="usage" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Loading usage…" shape="rows" />
      ) : q.data.points.length === 0 ? (
        <EmptyState title="No device reports yet.">
          <p>{"Embed your store build with telemetry on. Reports arrive after the app's next update check."}</p>
          <div className="mt-4 text-left">
            <CliCommand command="patchpilot embed --platform android --delivery-url <url> --telemetry" />
          </div>
        </EmptyState>
      ) : (
        <UsageCharts points={q.data.points} />
      )}
    </Section>
  );
}

function UsageCharts({ points }: { points: Parameters<typeof latestDay>[0] }) {
  const latest = latestDay(points)!;
  const daily = dailyTotals(points, DAYS);
  const top = latest.updates.slice(0, TOP_UPDATES);
  const rest = latest.updates.slice(TOP_UPDATES).reduce((n, u) => n + u.installations, 0);
  const rows = top.map((u) => ({
    key: u.updateId || "embedded",
    label: u.updateId ? <span className="font-mono text-[13px]">{shortId(u.updateId)}</span> : "Built-in bundle",
    value: u.installations,
  }));
  if (rest > 0) rows.push({ key: "other", label: "Other updates", value: rest });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Active installations" value={latest.total.toLocaleString("en-US")} hint={`On ${dayLabel(latest.day)} (UTC)`} />
        <Stat label="Android" value={latest.android.toLocaleString("en-US")} hint={`${share(latest.android, latest.total)} of that day`} />
        <Stat label="iOS" value={latest.ios.toLocaleString("en-US")} hint={`${share(latest.ios, latest.total)} of that day`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className={`${panelClass} p-5`}>
          <h3 className="mb-3 text-sm font-medium">Active installations, last {DAYS} days</h3>
          <DailyColumns points={daily} unit={["installation", "installations"]} label={`Active installations per day, last ${DAYS} days`} />
        </div>
        <div className={`${panelClass} p-5`}>
          <h3 className="mb-3 text-sm font-medium">Running on {dayLabel(latest.day)}</h3>
          <BarList rows={rows} of={latest.total} label={`Installations per update on ${dayLabel(latest.day)}`} />
        </div>
      </div>
    </div>
  );
}

function share(part: number, total: number): string {
  return total === 0 ? "0%" : `${Math.round((part / total) * 100)}%`;
}
