"use client";

import { Label } from "@patchpilot/ui/components/label";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { api } from "../../../../../../api";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { DeviceText } from "../device-text";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { ProfilesSection } from "./profiles-section";
import { msText, shareText, startGroups, vitalsFromUrl, vitalsPeriods, vitalsToUrl, type VitalsView } from "./vitals-rules";

const th = "px-4 py-2 font-medium";
const num = "px-4 py-2.5 text-right font-mono text-[13px] whitespace-nowrap tabular-nums";
const n = (v: bigint | number) => Number(v).toLocaleString("en-US");

/** A titled table card. */
function Table({ title, note, head, children }: { title: string; note?: string; head: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
      </div>
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">{head}</tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Mobile vitals (ADR-0050): cold and warm app start by release, screens with their load times and slow and frozen
 * frames, and HTTP calls with their timing and failures, from the app's sampled traces.
 */
export function PerformancePage({ orgId, appId }: { orgId: string; appId: string }) {
  const [view, setView] = useState<VitalsView>(() => (typeof window === "undefined" ? vitalsFromUrl("") : vitalsFromUrl(window.location.search)));
  const [release, setRelease] = useState(view.version);
  const set = (v: Partial<VitalsView>) => setView((x) => ({ ...x, ...v }));
  useEffect(() => {
    const next = vitalsToUrl(window.location.search, view);
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [view]);
  const vitals = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "vitals", view],
    queryFn: () => api.monitoring.getVitals({ organizationId: orgId, appId, days: view.days, version: view.version, platform: view.platform }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(vitals.error);

  let body: ReactNode;
  if (vitals.isPending) {
    body = <Loading label="Loading performance…" />;
  } else if (vitals.isError) {
    body = <MonitoringLoadState error={vitals.error} what="performance" missing="App not found." onRetry={() => void vitals.refetch()} retrying={vitals.isFetching} />;
  } else if (vitals.data.starts.length === 0 && vitals.data.screens.length === 0 && vitals.data.calls.length === 0) {
    body = (
      <EmptyState title="No traces in this period.">
        Performance comes from sampled traces. Turn tracing on under Tracing on the{" "}
        <Link href={routes.appStability(orgId, appId)} className="font-medium text-foreground underline underline-offset-4">
          Issues page
        </Link>
        , then update the app to an SDK that sends app starts and frames.
      </EmptyState>
    );
  } else {
    const v = vitals.data;
    body = (
      <div className="space-y-6" aria-busy={vitals.isFetching}>
        <Table
          title="App start"
          note="From the process start to the first screen's first frame."
          head={
            <>
              <th scope="col" className={th}>Start</th>
              <th scope="col" className={`${th} text-right`}>Starts</th>
              <th scope="col" className={`${th} text-right`}>Median</th>
              <th scope="col" className={`${th} hidden text-right sm:table-cell`}>p75</th>
              <th scope="col" className={`${th} text-right`}>p95</th>
            </>
          }
        >
          {startGroups(v.starts).flatMap((g) => [
            <tr key={g.op} className="border-b last:border-b-0 font-medium">
              <td className="px-4 py-2.5">{g.label}</td>
              <td className={num}>{g.all ? n(g.all.count) : "—"}</td>
              <td className={num}>{g.all ? msText(g.all.p50Ms) : "—"}</td>
              <td className={`${num} hidden sm:table-cell`}>{g.all ? msText(g.all.p75Ms) : "—"}</td>
              <td className={num}>{g.all ? msText(g.all.p95Ms) : "—"}</td>
            </tr>,
            ...g.releases.map((r) => (
              <tr key={`${g.op}-${r.version}`} className="border-b last:border-b-0 text-muted-foreground">
                <td className="px-4 py-2 pl-8 font-mono text-[13px]">{r.version}</td>
                <td className={num}>{n(r.count)}</td>
                <td className={num}>{msText(r.p50Ms)}</td>
                <td className={`${num} hidden sm:table-cell`}>{msText(r.p75Ms)}</td>
                <td className={num}>{msText(r.p95Ms)}</td>
              </tr>
            )),
          ])}
        </Table>
        <Table
          title="Screens"
          note="Slow: over 1.5 frame intervals. Frozen: over 700 ms."
          head={
            <>
              <th scope="col" className={th}>Screen</th>
              <th scope="col" className={`${th} text-right`}>Loads</th>
              <th scope="col" className={`${th} hidden text-right sm:table-cell`}>Median load</th>
              <th scope="col" className={`${th} text-right`}>p95 load</th>
              <th scope="col" className={`${th} hidden text-right md:table-cell`}>Slow frames</th>
              <th scope="col" className={`${th} text-right`}>Frozen frames</th>
            </>
          }
        >
          {v.screens.map((s) => (
            <tr key={s.screen} className="border-b last:border-b-0">
              <td className="max-w-64 px-4 py-2.5 break-words">
                <DeviceText>{s.screen}</DeviceText>
              </td>
              <td className={num}>{n(s.loads)}</td>
              <td className={`${num} hidden sm:table-cell`}>{msText(s.p50Ms)}</td>
              <td className={num}>{msText(s.p95Ms)}</td>
              <td className={`${num} hidden md:table-cell`}>{shareText(s.slowFrames, s.frames)}</td>
              <td className={`${num} ${Number(s.frozenFrames) > 0 ? "text-destructive" : ""}`}>
                {shareText(s.frozenFrames, s.frames)}
                {Number(s.frozenFrames) > 0 ? <span className="block font-sans text-xs">{n(s.frozenFrames)} frozen</span> : null}
              </td>
            </tr>
          ))}
        </Table>
        <Table
          title="HTTP calls"
          note="Failed: no response, a timeout, a cancel or a 4xx or 5xx status."
          head={
            <>
              <th scope="col" className={th}>Call</th>
              <th scope="col" className={`${th} text-right`}>Calls</th>
              <th scope="col" className={`${th} hidden text-right sm:table-cell`}>Median</th>
              <th scope="col" className={`${th} text-right`}>p95</th>
              <th scope="col" className={`${th} text-right`}>Failed</th>
            </>
          }
        >
          {v.calls.map((c) => (
            <tr key={`${c.host} ${c.description}`} className="border-b last:border-b-0">
              <td className="max-w-80 px-4 py-2.5 break-words">
                <span className="font-mono text-[13px]">{c.description}</span>
                {c.host ? <span className="block text-xs text-muted-foreground">{c.host}</span> : null}
              </td>
              <td className={num}>{n(c.calls)}</td>
              <td className={`${num} hidden sm:table-cell`}>{msText(c.p50Ms)}</td>
              <td className={num}>{msText(c.p95Ms)}</td>
              <td className={num}>{shareText(c.failed, c.calls)}</td>
            </tr>
          ))}
        </Table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Performance" description="App starts, screen loads, frames and HTTP calls from your app's sampled traces." actions={<StabilityNav orgId={orgId} appId={appId} current="performance" />} />
      <div role="group" aria-label="Filters" className="flex flex-wrap items-end gap-3">
        <SelectField label="Period" className="w-40" value={String(view.days)} onValueChange={(d) => set({ days: Number(d) })}
          options={vitalsPeriods.map((d) => ({ value: String(d), label: d === 1 ? "Last 24 hours" : `Last ${d} days` }))} />
        <SelectField label="Platform" className="w-36" value={view.platform} onValueChange={(p) => set({ platform: p })}
          options={[{ value: "", label: "All" }, { value: "android", label: "Android" }, { value: "ios", label: "iOS" }]} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            set({ version: release.trim() });
          }}
        >
          <Label htmlFor="vitals-release">Release</Label>
          <input id="vitals-release" value={release} maxLength={64} placeholder="All" onChange={(e) => setRelease(e.target.value)} onBlur={() => set({ version: release.trim() })}
            className="mt-2 h-9 w-40 rounded-md border border-input bg-background px-2.5 font-mono text-sm" />
        </form>
      </div>
      {body}
      <p className="text-xs text-muted-foreground">Only sampled traces count, at the app&apos;s tracing rate. Frozen frames, slow cold starts and repeated calls also open performance issues.</p>
      <ProfilesSection orgId={orgId} appId={appId} days={view.days} />
    </div>
  );
}
