"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, panelClass, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";

import { listOrganizations, organizationsKey } from "../../../../../../organization-list-query";
import { canManage } from "../../../../../../permissions";
import { formatDateTime } from "../../../../../../dates";
import { getUpdateProblems, listProblemDevices, orgKeys } from "../../../../queries";
import { usePagedList } from "../../../../use-paged-list";
import { DeviceTimeline } from "./device-timeline";
import { deviceLabel, families, familyTotals, problemLabel, problems, problemsCsv, runtimeLabel, shortId } from "./problem-rules";

/** Most rows one CSV export pages through. shortcut: a browser-built file, move to a server export if fleets outgrow it. */
const CSV_MAX = 5000;

/**
 * Which installations have trouble with this update (insights slice 2): problems by reason with the usual fix, the
 * affected installations (searchable by ID start, paged, exportable) and one installation's history.
 */
export function UpdateProblems({ orgId, appId, updateId }: { orgId: string; appId: string; updateId: string }) {
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<string>();
  const [exporting, setExporting] = useState(false);
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const counts = useQuery({ queryKey: orgKeys.updateProblems(orgId, appId, updateId), queryFn: () => getUpdateProblems(orgId, appId, updateId) });
  const { search, setSearch, pages, list } = usePagedList([...orgKeys.updateProblems(orgId, appId, updateId), "devices", filter], async (req) => {
    const d = await listProblemDevices(orgId, appId, updateId, filter, req.search, req.pageSize, req.pageToken);
    return { items: d.devices.map((device) => ({ device, build: runtimeLabel(d.runtimes, device.runtimeId) })), next: d.nextPageToken };
  });

  async function exportCsv() {
    setExporting(true);
    try {
      const all = [];
      const runtimes = [];
      let token = "";
      do {
        const d = await listProblemDevices(orgId, appId, updateId, filter, search.trim(), 200, token);
        all.push(...d.devices);
        runtimes.push(...d.runtimes);
        token = d.nextPageToken;
      } while (token && all.length < CSV_MAX);
      const url = URL.createObjectURL(new Blob([problemsCsv(all, runtimes)], { type: "text/csv" }));
      Object.assign(document.createElement("a"), { href: url, download: `problem-installations-${filter || "all"}.csv` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } finally {
      setExporting(false);
    }
  }

  const header = (
    <>
      Installations that keep failing to download this update, went back from it, or are stuck before running or confirming it. From device
      reports of the last {counts.data?.windowDays ?? 90} days.
    </>
  );
  if (counts.isError) {
    return (
      <Section id="problems" title="Problems" description={header}>
        <LoadError what="problems" onRetry={() => void counts.refetch()} retrying={counts.isFetching} />
      </Section>
    );
  }
  if (counts.isPending) {
    return (
      <Section id="problems" title="Problems" description={header}>
        <Loading label="Loading problems…" shape="rows" />
      </Section>
    );
  }
  const total = counts.data.counts.reduce((n, c) => n + c.installations, 0);
  if (total === 0) {
    return (
      <Section id="problems" title="Problems" description={header}>
        <EmptyState title="No installation reported a problem with this update.">Only builds with telemetry on report.</EmptyState>
      </Section>
    );
  }
  const byFamily = familyTotals(counts.data.counts);
  const shown = counts.data.counts.filter((c) => !filter || c.problem === filter || c.problem.startsWith(`${filter.split(".")[0]}.`));
  const chip = (key: string, label: string, n: number) => (
    <button
      key={key}
      type="button"
      aria-pressed={filter === key}
      onClick={() => setFilter(key)}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm ${filter === key ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
    >
      {label}
      <span className="tabular-nums text-xs text-muted-foreground">{n.toLocaleString("en-US")}</span>
    </button>
  );

  return (
    <Section id="problems" title="Problems" description={header}>
      <div className="space-y-4">
        <div role="group" aria-label="Problem" className="inline-flex flex-wrap gap-0.5 rounded-lg bg-muted p-0.5">
          {chip("", "All", total)}
          {families.filter((f) => byFamily[f.key]).map((f) => chip(f.key, f.label, byFamily[f.key]!))}
        </div>

        <ul className={`${panelClass} divide-y`}>
          {shown.map((c) => (
            <li key={c.problem}>
              <button
                type="button"
                aria-pressed={filter === c.problem}
                onClick={() => setFilter(filter === c.problem ? c.problem.split(".")[0]! : c.problem)}
                className={`flex w-full items-start gap-4 px-4 py-3 text-left text-sm hover:bg-muted/50 ${filter === c.problem ? "bg-muted/60" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{problemLabel(c.problem)}</span>
                  {problems[c.problem] ? <span className="block text-muted-foreground">{problems[c.problem]!.fix}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums font-medium">{c.installations.toLocaleString("en-US")}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-xs">
            <SearchField label="Search by installation ID" value={search} onChange={setSearch} />
          </div>
          <button type="button" className={buttonClass.secondary} disabled={exporting} onClick={() => void exportCsv()}>
            <Download aria-hidden className="size-4" />
            {exporting ? "Preparing CSV…" : "Export CSV"}
          </button>
        </div>

        {list.isError ? (
          <LoadError what="installations" onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : !list.data ? (
          <Loading label="Loading installations…" shape="rows" />
        ) : list.data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No installation matches.</p>
        ) : (
          <div className={`${panelClass} overflow-x-auto`}>
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Installation</th>
                  <th scope="col" className="px-4 py-2 font-medium">Build</th>
                  <th scope="col" className="px-4 py-2 font-medium">Problem</th>
                  <th scope="col" className="px-4 py-2 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.data.items.map(({ device: d, build }) => {
                  const seen = formatDateTime(d.lastSeen);
                  return (
                    <tr key={d.installationId}>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => setOpen(d.installationId)}
                          className="font-mono text-[13px] underline-offset-4 hover:underline"
                          aria-label={`History of installation ${shortId(d.installationId)}`}
                          title={d.installationId}
                        >
                          {shortId(d.installationId)}
                        </button>
                        <span className="block text-xs text-muted-foreground">
                          {deviceLabel(d.platform, d.osVersion)} · {d.channel}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {build}
                        {d.sdkVersion ? <span className="block text-xs">SDK {d.sdkVersion}</span> : null}
                      </td>
                      <td className="px-4 py-2.5">
                        {problemLabel(d.problem)}
                        {d.tries > 1 ? <span className="block text-xs text-muted-foreground">{d.tries} failed downloads</span> : null}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground tabular-nums">{seen ? <time dateTime={seen.iso}>{seen.text}</time> : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {list.data ? <Pager page={pages.page} nextToken={list.data.next} onPrevious={pages.previous} onNext={pages.next} busy={list.isFetching} /> : null}
      </div>
      {open ? (
        <DeviceTimeline orgId={orgId} appId={appId} updateId={updateId} installationId={open} canDelete={!!role && canManage(role)} onClose={() => setOpen(undefined)} />
      ) : null}
    </Section>
  );
}
