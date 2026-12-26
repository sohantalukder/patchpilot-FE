"use client";

import { Platform } from "@patchpilot/api/customer";
import { BarList, dayLabel, LineChart, type LineSeries } from "@patchpilot/ui/charts";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading, panelClass, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { formatDateTime } from "../../../../../dates";
import { getAppInsights, getAppUsage, listPlans, listUpdates, orgKeys } from "../../../queries";
import { CliCommand } from "../cli-command";
import {
  activeOn,
  activePerDay,
  averageOf,
  byUpdate,
  changeOf,
  daysOf,
  deliveryPerDay,
  deliveryTotals,
  lastPeriod,
  percent,
  presets,
  previousOf,
  requestDays,
  todayOf,
  unlockingPlan,
  versionsInUse,
  windowStart,
  type Period,
} from "./insights-rules";
import { RangeBar, type Range, type View } from "./range-bar";

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

/**
 * The Insights tab (ADR-0017, insights plan slice 1): figures with their change, active installations over any range
 * the plan keeps (total, by platform or by update, optionally against the period before), delivery per day and the
 * versions devices run. Everything comes from the daily rollups of opt-in device reports.
 */
export function AppInsights({ orgId, appId }: { orgId: string; appId: string }) {
  const today = todayOf();
  const [range, setRange] = useState<Range>({ kind: "preset", days: 30 });
  const [compare, setCompare] = useState(true);
  const [view, setView] = useState<View>("total");

  const plans = useQuery({ queryKey: orgKeys.plans(orgId), queryFn: () => listPlans(orgId) });
  const updates = useQuery({ queryKey: orgKeys.updates(orgId, appId), queryFn: () => listUpdates(orgId, appId) });
  const asked: Period = range.kind === "preset" ? lastPeriod(range.days, today) : range.period;
  const days = requestDays(asked, compare, today);
  const usage = useQuery({ queryKey: orgKeys.usage(orgId, appId, days), queryFn: () => getAppUsage(orgId, appId, days) });
  const insights = useQuery({ queryKey: orgKeys.insights(orgId, appId, days), queryFn: () => getAppInsights(orgId, appId, days) });

  if (usage.isError || insights.isError) {
    return <LoadError what="insights" onRetry={() => void (usage.refetch(), insights.refetch())} retrying={usage.isFetching || insights.isFetching} />;
  }
  if (!usage.data || !insights.data) return <Loading label="Loading insights…" shape="rows" />;

  const retained = usage.data.retainedDays;
  const earliest = windowStart(retained, today);
  // A preset longer than the plan keeps falls back to the longest one it does (the request already covers it).
  const fallback = [...presets].reverse().find((p) => p.days <= retained)?.days ?? retained;
  const period: Period = range.kind === "custom" ? range.period : lastPeriod(range.days <= retained ? range.days : fallback, today);
  const shownRange: Range = range.kind === "custom" ? range : { kind: "preset", days: range.days <= retained ? range.days : fallback };
  const prev = previousOf(period);
  const canCompare = prev.start >= earliest;
  const comparing = compare && canCompare;
  const unlock = (n: number) => (n <= retained ? undefined : (unlockingPlan(n, plans.data ?? []) ?? "a larger plan"));

  if (usage.data.points.length === 0 && insights.data.delivery.length === 0) {
    return (
      <div className={`${panelClass} grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]`}>
        <div>
          <p className="font-medium">No device reports yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Insights appear after the app&apos;s next update check, from builds embedded with telemetry on. Your plan keeps {retained} days.
          </p>
        </div>
        <CliCommand command="patchpilot embed --telemetry --platform android --delivery-url <url>" />
      </div>
    );
  }

  const shown = daysOf(period);
  const before = daysOf(prev);
  const points = usage.data.points;
  const numberOf = (id: string) => updates.data?.find((u) => u.id === id)?.number;

  const active = activePerDay(points, shown);
  const activeBefore = activePerDay(points, before);
  let series: LineSeries[];
  if (view === "platform") {
    series = [
      { key: "android", label: "Android", values: activeOn(points, shown, Platform.ANDROID), color: colors[0]! },
      { key: "ios", label: "iOS", values: activeOn(points, shown, Platform.IOS), color: colors[1]! },
    ];
  } else if (view === "update") {
    series = byUpdate(points, shown, numberOf).map((l, i) => ({ ...l, color: l.key === "other" ? "var(--chart-muted)" : colors[i]! }));
  } else {
    series = [{ key: "active", label: "Active installations", values: active, color: colors[0]! }];
    if (comparing) series.push({ key: "before", label: "Period before", values: activeBefore, color: "var(--chart-muted)", dashed: true, days: before });
  }

  const delivery = insights.data.delivery;
  const now = deliveryTotals(delivery, period);
  const then = deliveryTotals(delivery, prev);
  const perDay = deliveryPerDay(delivery, shown);
  const versions = versionsInUse(insights.data.runtimes, insights.data.runtimePoints, period);
  const avg = averageOf(active);
  const updated = formatDateTime(usage.data.computeTime);
  const vs = comparing ? "the period before" : undefined;

  return (
    <div className="space-y-8">
      <RangeBar
        range={shownRange}
        onRange={setRange}
        earliest={earliest}
        today={today}
        unlock={unlock}
        compare={compare}
        onCompare={setCompare}
        canCompare={canCompare}
        view={view}
        onView={setView}
      />

      <dl className={`${panelClass} grid divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x [&>*]:border-border`}>
        <Figure label="Daily active installations" value={avg?.toLocaleString("en-US") ?? "—"} trend={vs ? changeOf(avg, averageOf(activeBefore)) : undefined} vs={vs} note="Average of days with reports" />
        <Figure label="Updates downloaded" value={now.downloaded.toLocaleString("en-US")} trend={vs ? changeOf(now.downloaded, then.downloaded) : undefined} vs={vs} note="Verified and stored on devices" />
        <Figure
          label="Download failures"
          value={percent(now.failed, now.downloaded + now.failed) ?? "—"}
          note={`${now.failed.toLocaleString("en-US")} failed of ${(now.downloaded + now.failed).toLocaleString("en-US")} tries`}
        />
        <Figure label="Rolled back" value={percent(now.rolledBack, now.started) ?? "—"} note={`${now.rolledBack.toLocaleString("en-US")} of ${now.started.toLocaleString("en-US")} first starts`} />
      </dl>

      <Section id="active" title="Active installations" description="Installations that started the app each day (UTC), counted once a day.">
        <div className={`${panelClass} p-5`}>
          <LineChart days={shown} series={series} label={`Active installations per day, ${view === "total" ? "total" : view === "platform" ? "by platform" : "by update"}`} />
        </div>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="delivery" title="Delivery" description="Downloads devices verified, and downloads that failed, per day.">
          <div className={`${panelClass} p-5`}>
            <LineChart
              days={shown}
              label="Update downloads per day"
              series={[
                { key: "downloaded", label: "Downloaded", values: perDay.downloaded, color: colors[0]! },
                { key: "failed", label: "Failed", values: perDay.failed, color: colors[1]! },
              ]}
            />
          </div>
        </Section>
        <Section id="versions" title="Versions in use" description={versions.day ? `Installations per native build on ${dayLabel(versions.day)} (UTC).` : "Installations per native build."}>
          <div className={`${panelClass} p-5`}>
            {versions.rows.length ? (
              <BarList
                label="Installations per native build"
                rows={versions.rows.slice(0, 8).map((r) => ({ key: r.key, label: `${r.platform} · ${r.label}`, value: r.installations }))}
              />
            ) : (
              <p className="text-sm text-muted-foreground">No version breakdown for this range. Versions are counted from the last 90 days of device reports onward.</p>
            )}
          </div>
        </Section>
      </div>

      <p className="text-xs text-muted-foreground">
        Counts are installations, not people: a reinstall is a new installation. Only builds with telemetry on report. Your plan keeps {retained} days.
        {updated ? (
          <>
            {" "}
            Updated <time dateTime={updated.iso}>{updated.text}</time>.
          </>
        ) : null}
      </p>
    </div>
  );
}

function Figure({ label, value, trend, vs, note }: { label: string; value: ReactNode; trend?: number; vs?: string; note: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1">
        <span className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
          {trend !== undefined ? (
            <span className={`text-xs tabular-nums ${trend >= 0 ? "text-success" : "text-warning"}`}>
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}%<span className="sr-only"> compared with {vs}</span>
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
      </dd>
    </div>
  );
}
