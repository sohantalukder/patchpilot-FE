"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { Label } from "@patchpilot/ui/components/label";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { freeRate, medianRate, periods, rateText, sortReleases, stageLabel, viewFromUrl, viewToUrl, type HealthView } from "./health-rules";

/** The period, platform, channel and sort selects, shared with the release page's period. */
export function HealthFilters({ view, set, sort = true }: { view: HealthView; set: (v: Partial<HealthView>) => void; sort?: boolean }) {
  const [channel, setChannel] = useState(view.channel);
  return (
    <div role="group" aria-label="Filters" className="flex flex-wrap items-end gap-3">
      <SelectField label="Period" className="w-40" value={String(view.days)} onValueChange={(v) => set({ days: Number(v) })}
        options={periods.map((d) => ({ value: String(d), label: d === 1 ? "Last 24 hours" : `Last ${d} days` }))} />
      <SelectField label="Platform" className="w-36" value={view.platform} onValueChange={(v) => set({ platform: v })}
        options={[{ value: "", label: "All" }, { value: "android", label: "Android" }, { value: "ios", label: "iOS" }]} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set({ channel: channel.trim() });
        }}
      >
        <Label htmlFor="health-channel">Channel</Label>
        <input id="health-channel" value={channel} maxLength={100} placeholder="All" onChange={(e) => setChannel(e.target.value)} onBlur={() => set({ channel: channel.trim() })}
          className="mt-2 h-9 w-40 rounded-md border border-input bg-background px-2.5 text-sm" />
      </form>
      {sort ? (
        <SelectField label="Sort" className="w-40" value={view.sort} onValueChange={(v) => set({ sort: v as HealthView["sort"] })}
          options={[{ value: "version", label: "Newest version" }, { value: "adoption", label: "Adoption" }, { value: "crashFree", label: "Crash-free sessions" }, { value: "sessions", label: "Sessions" }]} />
      ) : null}
    </div>
  );
}

/** The view kept in the page URL, as Explore keeps its query. */
export function useHealthView(): [HealthView, (v: Partial<HealthView>) => void] {
  const [view, setView] = useState<HealthView>(() => (typeof window === "undefined" ? viewFromUrl("") : viewFromUrl(window.location.search)));
  useEffect(() => {
    const next = viewToUrl(window.location.search, view);
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [view]);
  return [view, (v) => setView((x) => ({ ...x, ...v }))];
}

/** A bar for a share of 0 to 1, with its percentage in text. */
function Share({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-muted">
        <span className="block h-full bg-[var(--chart-1)]" style={{ width: `${pct}%` }} />
      </span>
      <span className="font-mono text-[13px] tabular-nums">{pct}%</span>
    </span>
  );
}

const th = "px-4 py-2 font-medium";
const num = "px-4 py-3 text-right font-mono text-[13px] tabular-nums";

/**
 * Release health (ADR-0049): each app version with sessions in the period, its stage and adoption over the last 24
 * hours, crash-free sessions and installations, sessions and new issues. Crash-free rates under the app's median are
 * marked in words as well as colour.
 */
export function ReleasesPage({ orgId, appId }: { orgId: string; appId: string }) {
  const [view, set] = useHealthView();
  const filter = { days: view.days, platform: view.platform, channel: view.channel };
  const list = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "release-health", filter],
    queryFn: () => api.monitoring.listReleaseHealth({ organizationId: orgId, appId, filter }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(list.error);

  let body: ReactNode;
  if (list.isPending) {
    body = <Loading label="Loading releases…" />;
  } else if (list.isError) {
    body = <MonitoringLoadState error={list.error} what="the releases" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  } else if (list.data.releases.length === 0) {
    body = (
      <EmptyState title="No sessions in this period.">
        {view.platform || view.channel ? "Try another platform or channel, or a longer period." : "Releases show here once your app sends sessions from verified installations."}
      </EmptyState>
    );
  } else {
    const median = medianRate(list.data.releases);
    body = (
      <div aria-busy={list.isFetching} className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className={th}>Release</th>
              <th scope="col" className={th}>Stage</th>
              <th scope="col" className={`${th} hidden sm:table-cell`}>Adoption, 24 h</th>
              <th scope="col" className={`${th} text-right`}>Crash-free sessions</th>
              <th scope="col" className={`${th} hidden text-right md:table-cell`}>Crash-free installations</th>
              <th scope="col" className={`${th} hidden text-right md:table-cell`}>Sessions</th>
              <th scope="col" className={`${th} hidden text-right lg:table-cell`}>New issues</th>
              <th scope="col" className={`${th} hidden lg:table-cell`}>First seen</th>
            </tr>
          </thead>
          <tbody>
            {sortReleases(list.data.releases, view.sort).map((r) => {
              const stage = stageLabel(r.stage);
              const rate = freeRate(r.sessions, r.crashed);
              const low = rate !== undefined && median !== undefined && rate < median;
              const first = formatRelative(r.firstTime);
              return (
                <tr key={r.version} className="border-b last:border-b-0 align-middle">
                  <td className="px-4 py-3">
                    <Link href={routes.appReleaseHealthVersion(orgId, appId, r.version)} className="font-mono text-[13px] font-medium underline-offset-4 hover:underline">
                      {r.version}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{r.platforms.map((p) => (p === "ios" ? "iOS" : "Android")).join(", ")}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={stage.tone}>{stage.label}</Badge>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <Share value={r.adoption} />
                  </td>
                  <td className={`${num} ${low ? "text-destructive" : ""}`}>
                    {rateText(rate)}
                    {low ? <span className="block font-sans text-xs">below median</span> : null}
                  </td>
                  <td className={`${num} hidden md:table-cell`}>{rateText(freeRate(r.installations, r.crashedInstallations))}</td>
                  <td className={`${num} hidden md:table-cell`}>{Number(r.sessions).toLocaleString("en-US")}</td>
                  <td className={`${num} hidden lg:table-cell`}>{Number(r.newIssues).toLocaleString("en-US")}</td>
                  <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground lg:table-cell">
                    {first ? (
                      <time dateTime={first.iso} title={first.full}>
                        {first.text}
                      </time>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Releases" description="Crash-free sessions and installations, adoption and new issues for each app version." actions={<StabilityNav orgId={orgId} appId={appId} current="releases" />} />
      <HealthFilters view={view} set={set} />
      {body}
      <p className="text-xs text-muted-foreground">
        Counts sessions from verified installations, not debug builds. Adopted: at least 10% of the last 24 hours&apos; sessions. Replaced: a newer version is adopted and this one is under 10%.
      </p>
    </div>
  );
}
