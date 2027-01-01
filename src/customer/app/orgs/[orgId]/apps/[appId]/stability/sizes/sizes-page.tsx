"use client";

import type { BuildSize } from "@patchpilot/api/customer";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { CliCommand } from "../../cli-command";
import { DeviceText } from "../device-text";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { buildName, compareCategories, deltaText, previousOf, sizeText } from "./size-rules";

const th = "px-4 py-2 font-medium";
const num = "px-4 py-2.5 text-right font-mono text-[13px] whitespace-nowrap tabular-nums";
const platformName = (p: string) => (p === "ios" ? "iOS" : "Android");

/** The change from the previous build, in red when the build grew. */
function Delta({ now, prev }: { now: bigint; prev: bigint }) {
  const text = deltaText(now, prev);
  if (!text) return <span className="text-muted-foreground">—</span>;
  return <span className={Number(now) > Number(prev) ? "text-destructive" : "text-muted-foreground"}>{text}</span>;
}

/** One build's download size by category next to the previous build's, and its largest files. */
function BuildDetail({ build, prev }: { build: BuildSize; prev: BuildSize | undefined }) {
  const rows = compareCategories(build, prev);
  const top = Math.max(1, ...rows.map((r) => Number(r.part.download)));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section aria-label="Download size by category" className="min-w-0 space-y-3 rounded-md border bg-card p-4">
        <h2 className="text-sm font-semibold">
          {buildName(build)} by category
          {prev ? <span className="font-normal text-muted-foreground"> vs {buildName(prev)}</span> : null}
        </h2>
        <ul className="space-y-2">
          {rows.map(({ part, prev: before }) => (
            <li key={part.name} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_4.5rem_4.5rem] items-center gap-x-3 text-sm sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_5rem_5rem]">
              <DeviceText className="truncate">{part.name}</DeviceText>
              <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className="block h-full rounded-full bg-chart-1" style={{ width: `${(100 * Number(part.download)) / top}%` }} />
              </span>
              <span className="text-right font-mono text-[13px] whitespace-nowrap tabular-nums">{sizeText(part.download)}</span>
              <span className="text-right font-mono text-[13px] whitespace-nowrap tabular-nums">
                <Delta now={part.download} prev={BigInt(before)} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Largest files" className="min-w-0 overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className={th}>Largest files</th>
              <th className={`${th} text-right`}>Download</th>
              <th className={`${th} text-right`}>Install</th>
            </tr>
          </thead>
          <tbody>
            {build.files.map((f) => (
              <tr key={f.name} className="border-b last:border-0">
                <td className="w-full px-4 py-2.5 font-mono text-[13px] [overflow-wrap:anywhere]">
                  <DeviceText>{f.name}</DeviceText>
                </td>
                <td className={num}>{sizeText(f.download)}</td>
                <td className={num}>{sizeText(f.install)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

/**
 * Build sizes (ADR-0055): each store build's download and install size as CI analysed its archive, the change from the
 * platform's previous build, and one build's categories and largest files. Sizes are estimates from the archive.
 */
export function SizesPage({ orgId, appId }: { orgId: string; appId: string }) {
  const sizes = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "build-sizes"], queryFn: () => api.monitoring.listBuildSizes({ organizationId: orgId, appId }) });
  useEndSessionOnUnauthenticated(sizes.error);
  const [picked, setPicked] = useState(0);
  let body;
  if (sizes.isPending) body = <Loading label="Loading build sizes…" shape="rows" />;
  else if (sizes.isError) body = <MonitoringLoadState error={sizes.error} what="the build sizes" missing="App not found." onRetry={() => void sizes.refetch()} retrying={sizes.isFetching} />;
  else if (sizes.data.builds.length === 0) {
    body = (
      <EmptyState title="No build sizes yet.">
        <p>Analyse each store build in CI. The archive stays on your machine; only its size summary is uploaded.</p>
        <div className="mt-3">
          <CliCommand command="patchpilot monitor size --platform android --app-version 4.2.0 --app-build 412 --file app-release.aab" />
        </div>
      </EmptyState>
    );
  } else {
    const builds = sizes.data.builds;
    const build = builds[Math.min(picked, builds.length - 1)]!;
    body = (
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className={th}>Build</th>
                <th className={`${th} hidden sm:table-cell`}>Platform</th>
                <th className={`${th} text-right`}>Download</th>
                <th className={`${th} hidden text-right sm:table-cell`}>Install</th>
                <th className={`${th} text-right`}>Change</th>
                <th className={`${th} hidden sm:table-cell`}>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {builds.map((b, i) => {
                const at = formatRelative(b.updateTime);
                return (
                  <tr key={`${b.platform}-${b.appVersion}-${b.appBuild}`} className={`border-b last:border-0 ${b === build ? "bg-muted/60" : ""}`}>
                    <td className="px-4 py-2.5">
                      <button type="button" aria-pressed={b === build} onClick={() => setPicked(i)} className="text-left font-mono text-[13px] underline-offset-4 hover:underline">
                        {buildName(b)}
                      </button>
                      <span className="block text-xs text-muted-foreground sm:hidden">{platformName(b.platform)}</span>
                    </td>
                    <td className="hidden px-4 py-2.5 sm:table-cell">{platformName(b.platform)}</td>
                    <td className={num}>{sizeText(b.download)}</td>
                    <td className={`${num} hidden sm:table-cell`}>{sizeText(b.install)}</td>
                    <td className={num}>
                      <Delta now={b.download} prev={b.prevDownload} />
                    </td>
                    <td className="hidden px-4 py-2.5 text-muted-foreground sm:table-cell">{at ? <time dateTime={at.iso} title={at.full}>{at.text}</time> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <BuildDetail build={build} prev={previousOf(builds, build)} />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title="Sizes"
        description="What each store build downloads and installs, from the archive your CI analysed. Sizes are estimates; a store's own numbers can differ."
        actions={<StabilityNav orgId={orgId} appId={appId} current="sizes" />}
      />
      {body}
    </div>
  );
}
