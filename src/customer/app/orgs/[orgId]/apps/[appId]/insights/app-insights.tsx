"use client";

import { Platform } from "@patchpilot/api/customer";
import { BarList, dayLabel, LineChart, WeekHourHeatmap, type LineSeries } from "@patchpilot/ui/charts";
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
  byUpdate,
  changeOf,
  daysOf,
  deliveryPerDay,
  deliveryTotals,
  lastPeriod,
  newIn,
  percent,
  presets,
  previousOf,
  reachAt,
  reachPerDay,
  requestDays,
  todayOf,
  unlockingPlan,
  versionsInUse,
  windowStart,
  type Measure,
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
  const [measure, setMeasure] = useState<Measure>("daily");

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
  const reach = insights.data.reach;
  let series: LineSeries[];
  if (measure !== "daily") {
    const label = { weekly: "Active in 7 days", monthly: "Active in 28 days", new: "New installations" }[measure];
    series = [{ key: measure, label, values: reachPerDay(reach, shown, measure), color: colors[0]! }];
    if (comparing) series.push({ key: "before", label: "Period before", values: reachPerDay(reach, before, measure), color: "var(--chart-muted)", dashed: true, days: before });
  } else if (view === "platform") {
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
  const endNow = reachAt(reach, period);
  const endThen = reachAt(reach, prev);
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
        view={measure === "daily" ? view : "total"}
        onView={setView}
        splitDisabled={measure !== "daily"}
      />

      <dl className={`${panelClass} grid divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x [&>*]:border-border`}>
        <Figure
          label="Daily active"
          value={active.at(-1)?.toLocaleString("en-US") ?? "—"}
          trend={vs ? changeOf(active.at(-1), activeBefore.at(-1)) : undefined}
          vs={vs}
          note={`On ${dayLabel(period.end)}`}
        />
        <Figure label="Weekly active" value={endNow?.active7d.toLocaleString("en-US") ?? "—"} trend={vs ? changeOf(endNow?.active7d, endThen?.active7d) : undefined} vs={vs} note="Started the app in the last 7 days" />
        <Figure label="Monthly active" value={endNow?.active28d.toLocaleString("en-US") ?? "—"} trend={vs ? changeOf(endNow?.active28d, endThen?.active28d) : undefined} vs={vs} note="Started the app in the last 28 days" />
        <Figure label="New installations" value={newIn(reach, period).toLocaleString("en-US")} trend={vs ? changeOf(newIn(reach, period), newIn(reach, prev)) : undefined} vs={vs} note="Reported for the first time" />
      </dl>

      <Section
        id="active"
        title="Active installations"
        description="Installations that started the app (UTC days). Daily counts each installation once a day; weekly and monthly count it once in the 7 or 28 days ending on each day."
        action={<MeasureSwitch value={measure} onChange={setMeasure} />}
      >
        <div className={`${panelClass} p-5`}>
          <LineChart days={shown} series={series} label={`${measure === "daily" ? "Daily active" : measure === "weekly" ? "Weekly active" : measure === "monthly" ? "Monthly active" : "New"} installations per day${measure === "daily" && view !== "total" ? (view === "platform" ? ", by platform" : ", by update") : ""}`} />
        </div>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="delivery" title="Delivery" description="Downloads devices verified, and downloads that failed, per day.">
          <div className={`${panelClass} space-y-4 p-5`}>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <Stat label="Downloaded" value={now.downloaded.toLocaleString("en-US")} trend={vs ? changeOf(now.downloaded, then.downloaded) : undefined} />
              <Stat label="Failed" value={percent(now.failed, now.downloaded + now.failed) ?? "—"} note={`${now.failed.toLocaleString("en-US")} of ${(now.downloaded + now.failed).toLocaleString("en-US")}`} />
              <Stat label="Rolled back" value={percent(now.rolledBack, now.started) ?? "—"} note={`${now.rolledBack.toLocaleString("en-US")} of ${now.started.toLocaleString("en-US")} starts`} />
            </dl>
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

      <Section
        id="best-time"
        title="Best time to release"
        description={`App starts by weekday and hour over the last ${Math.min(28, retained)} days. Roll out when few people use the app, so a bad update reaches fewer of them before a guardrail or you can pause it.`}
      >
        <div className={`${panelClass} p-5`}>
          {insights.data.hours.length ? (
            <WeekHourHeatmap
              points={insights.data.hours.map((h) => ({ day: h.day, hour: h.hour, count: h.sessions }))}
              unit={["app start", "app starts"]}
              label="App starts by weekday and hour"
            />
          ) : (
            <p className="text-sm text-muted-foreground">No app starts reported in the last {Math.min(28, retained)} days.</p>
          )}
        </div>
      </Section>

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

function Stat({ label, value, trend, note }: { label: string; value: string; trend?: number; note?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="font-semibold tabular-nums">{value}</span>
        {trend !== undefined ? <span className={`text-xs tabular-nums ${trend >= 0 ? "text-success" : "text-warning"}`}>{trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}%</span> : null}
        {note ? <span className="w-full text-xs text-muted-foreground tabular-nums">{note}</span> : null}
      </dd>
    </div>
  );
}

const measures: [Measure, string][] = [
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
  ["new", "New"],
];

function MeasureSwitch({ value, onChange }: { value: Measure; onChange: (m: Measure) => void }) {
  return (
    <div role="group" aria-label="Count" className="inline-flex gap-0.5 rounded-lg bg-muted p-0.5">
      {measures.map(([m, label]) => (
        <button
          key={m}
          type="button"
          aria-pressed={value === m}
          onClick={() => onChange(m)}
          className={`inline-flex min-h-8 items-center rounded-md px-2.5 text-sm ${value === m ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
