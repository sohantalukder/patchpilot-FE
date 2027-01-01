"use client";

import type { GetReleaseHealthData } from "@patchpilot/api/customer";
import { LineChart, type LineSeries } from "@patchpilot/ui/charts";
import { Badge } from "@patchpilot/ui/components/badge";
import { DetailList, Loading, PageHeader } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { api } from "../../../../../../../api";
import { formatRelative } from "../../../../../../../dates";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { bucketsOf } from "../../explore/explore-fields";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { StabilityNav } from "../../stability-nav";
import { freeRate, lengthText, pointsText, rateText, stageLabel } from "../health-rules";
import { HealthFilters, useHealthView } from "../releases-page";
import { ReleaseCommits } from "./release-commits";

/** One figure with its label and a line under it. */
function Tile({ label, value, note, good }: { label: string; value: string; note?: string; good?: boolean }) {
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-1 rounded-md border bg-card p-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-heading text-2xl font-semibold tabular-nums">{value}</span>
      {note ? <span className={`text-xs ${good === undefined ? "text-muted-foreground" : good ? "text-[var(--success)]" : "text-destructive"}`}>{note}</span> : null}
    </section>
  );
}

/** A card with a heading. */
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0 space-y-3 rounded-md border bg-card p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** The day's crash-free session rate for each of the period's days; gaps where there were no sessions. */
export function dailyRates(days: string[], data: GetReleaseHealthData | undefined): (number | undefined)[] {
  const by = new Map((data?.days ?? []).map((d) => [d.day, freeRate(d.sessions, d.crashed)]));
  return days.map((d) => by.get(d));
}

const n = (v: bigint | number) => Number(v).toLocaleString("en-US");

/**
 * One release's health (ADR-0049): crash-free sessions and installations against a release to compare with,
 * adoption, session length, a daily crash-free chart, how sessions ended, the split by OTA update and the issues it
 * brought. Period, platform and channel filters as on the Releases list.
 */
export function ReleasePage({ orgId, appId, version }: { orgId: string; appId: string; version: string }) {
  const [view, set] = useHealthView();
  const filter = { days: view.days, platform: view.platform, channel: view.channel };
  const key = (v: string) => [...orgKeys.app(orgId, appId), "release-health", v, filter];
  const release = useQuery({ queryKey: key(version), queryFn: () => api.monitoring.getReleaseHealth({ organizationId: orgId, appId, version, filter }), placeholderData: keepPreviousData });
  const list = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "release-health", filter], queryFn: () => api.monitoring.listReleaseHealth({ organizationId: orgId, appId, filter }) });
  const others = (list.data?.releases ?? []).filter((r) => r.version !== version);
  const [picked, setPicked] = useState<string>();
  const compare = picked ?? others.find((r) => r.stage === "adopted")?.version ?? others[0]?.version ?? "";
  const other = useQuery({
    queryKey: key(compare),
    queryFn: () => api.monitoring.getReleaseHealth({ organizationId: orgId, appId, version: compare, filter }),
    enabled: compare !== "",
  });
  useEndSessionOnUnauthenticated(release.error);

  const back = (
    <Link href={routes.appReleaseHealth(orgId, appId)} className="underline-offset-4 hover:underline">
      Releases
    </Link>
  );
  let body: ReactNode;
  if (release.isPending) {
    body = <Loading label="Loading the release…" />;
  } else if (release.isError || !release.data.release) {
    body = <MonitoringLoadState error={release.error} what="this release" missing="No sessions of this release in the period." onRetry={() => void release.refetch()} retrying={release.isFetching} />;
  } else {
    const d = release.data;
    const r = d.release!;
    const o = other.data?.release;
    const cf = freeRate(r.sessions, r.crashed);
    const cfu = freeRate(r.installations, r.crashedInstallations);
    const ocf = o ? freeRate(o.sessions, o.crashed) : undefined;
    const ocfu = o ? freeRate(o.installations, o.crashedInstallations) : undefined;
    const vs = o ? ` vs ${o.version}` : "";
    const days = bucketsOf(view.days, "day");
    const series: LineSeries[] = [{ key: "this", label: r.version, values: dailyRates(days, d), color: "var(--chart-1)" }];
    if (o) series.push({ key: "other", label: o.version, values: dailyRates(days, other.data), color: "var(--muted-foreground)", dashed: true });
    const healthy = Number(r.sessions) - Number(r.errored) - Number(r.abnormal) - Number(r.crashed);
    const share = (x: number) => (Number(r.sessions) > 0 ? `${((100 * x) / Number(r.sessions)).toFixed(1)}%` : "—");
    const first = formatRelative(r.firstTime);
    const last = formatRelative(r.lastTime);
    body = (
      <div className="space-y-4" aria-busy={release.isFetching}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Crash-free sessions" value={rateText(cf)} note={pointsText(cf, ocf) ? `${pointsText(cf, ocf)}${vs}` : undefined} good={ocf === undefined || cf === undefined ? undefined : cf >= ocf} />
          <Tile label="Crash-free installations" value={rateText(cfu)} note={pointsText(cfu, ocfu) ? `${pointsText(cfu, ocfu)}${vs}` : undefined} good={ocfu === undefined || cfu === undefined ? undefined : cfu >= ocfu} />
          <Tile label="Adoption, last 24 h" value={`${Math.round(r.adoption * 100)}%`} note={`of sessions · ${n(r.recentSessions)} sessions`} />
          <Tile label="Session length, estimated" value={d.durationP50Ms === undefined ? "—" : lengthText(d.durationP50Ms)} note={d.durationP90Ms === undefined ? "No ended sessions yet" : `median · p90 ${lengthText(d.durationP90Ms)}`} />
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="min-w-0 space-y-4">
            <Card title="Crash-free sessions per day">
              {others.length > 0 ? (
                <SelectField label="Compare with" className="max-w-56" value={compare} onValueChange={setPicked} options={others.map((x) => ({ value: x.version, label: x.version }))} />
              ) : null}
              <LineChart days={days} series={series} label={`Crash-free sessions per day, ${r.version}${o ? ` and ${o.version}` : ""}`} format={(v) => `${v.toFixed(2)}%`} partial />
            </Card>
            <Card title="How sessions ended">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th scope="col" className="py-2 font-medium">Status</th>
                    <th scope="col" className="py-2 text-right font-medium">Sessions</th>
                    <th scope="col" className="py-2 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-[13px]">
                  {[
                    ["Healthy", healthy],
                    ["Errored (a handled error)", Number(r.errored)],
                    ["Abnormal (ANR, hang, killed)", Number(r.abnormal)],
                    ["Crashed", Number(r.crashed)],
                  ].map(([label, v]) => (
                    <tr key={label} className="border-b last:border-b-0">
                      <td className="py-2 font-sans">{label}</td>
                      <td className="py-2 text-right tabular-nums">{n(v as number)}</td>
                      <td className="py-2 text-right tabular-nums">{share(v as number)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="By OTA update">
              {d.updates.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sessions in the period.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th scope="col" className="py-2 font-medium">Update</th>
                      <th scope="col" className="py-2 text-right font-medium">Sessions</th>
                      <th scope="col" className="py-2 text-right font-medium">Crash-free</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.updates.map((u) => (
                      <tr key={u.updateId || "store"} className="border-b last:border-b-0">
                        <td className="py-2">{u.updateId ? `Update #${u.updateNumber}` : "Store build (no update)"}</td>
                        <td className="py-2 text-right font-mono text-[13px] tabular-nums">{n(u.sessions)}</td>
                        <td className="py-2 text-right font-mono text-[13px] tabular-nums">{rateText(freeRate(u.sessions, u.crashed))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
            <Card title="New issues in this release">
              {d.issues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No issue was first seen in this release.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {d.issues.map((i) => (
                    <li key={i.number} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
                      <span className="min-w-0 break-words">
                        <Link href={routes.appIssue(orgId, appId, i.number)} className="font-medium underline-offset-4 hover:underline">
                          #{i.number} {i.type}
                        </Link>{" "}
                        <span className="text-muted-foreground">{i.culprit}</span>
                      </span>
                      <span className="font-mono text-[13px] whitespace-nowrap text-muted-foreground">{n(i.events)} events</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <aside aria-label="Release details">
            <DetailList
              title="Details"
              items={[
                { label: "Platforms", value: r.platforms.map((p) => (p === "ios" ? "iOS" : "Android")).join(", ") },
                { label: "First seen", value: first?.text ?? "" },
                { label: "Last seen", value: last?.text ?? "" },
                { label: "Sessions", value: n(r.sessions) },
                { label: "Installations", value: n(r.installations) },
                { label: "New issues", value: n(r.newIssues) },
                { label: "Counted", value: "Verified installations, no debug builds" },
              ]}
            />
          </aside>
        </div>
      </div>
    );
  }

  const stage = release.data?.release ? stageLabel(release.data.release.stage) : undefined;
  return (
    <div className="space-y-6">
      <PageHeader title={version} description={back} actions={<StabilityNav orgId={orgId} appId={appId} current="releases" />} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <HealthFilters view={view} set={set} sort={false} />
        {stage ? <Badge variant={stage.tone}>{stage.label}</Badge> : null}
      </div>
      {body}
      <ReleaseCommits orgId={orgId} appId={appId} version={version} />
    </div>
  );
}
