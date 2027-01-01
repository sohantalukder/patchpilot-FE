"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { listOrganizations, organizationsKey } from "../../../../../../../organization-list-query";
import { canManageIssues } from "../../../../../../../permissions";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { quoteValue } from "../../issue-query";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { StabilityNav } from "../../stability-nav";
import { DashboardWidgetCard } from "../dashboard-widget";
import { WidgetForm, widths, type WidgetDraft } from "../widget-form";

/** The page's filters, as its URL keeps them: period, release, channel, platform. */
export type DashboardFilters = { days: number; release: string; channel: string; platform: string };

const periods = [1, 7, 14, 30, 90];

/** The terms the page's filters add to every widget's query. */
export function filterTerms(f: DashboardFilters): string {
  return [f.release && `release:${quoteValue(f.release)}`, f.channel && `channel:${quoteValue(f.channel)}`, f.platform && `platform:${f.platform}`].filter(Boolean).join(" ");
}

/** The filters from the page URL, with the dashboard's own period when the URL has none. */
export function filtersFromUrl(search: string, defaultDays: number): DashboardFilters {
  const p = new URLSearchParams(search);
  const days = Number(p.get("days"));
  const platform = p.get("platform") ?? "";
  return { days: periods.includes(days) ? days : defaultDays, release: p.get("release") ?? "", channel: p.get("channel") ?? "", platform: ["android", "ios"].includes(platform) ? platform : "" };
}

type Draft = { name: string; days: number; widgets: WidgetDraft[] };

/**
 * One dashboard (ADR-0047): its widgets in a four-column grid, each an Explore query, under filters that apply to all
 * of them. Roles that manage issues edit (rename, period, add, move, resize and remove widgets), duplicate and
 * delete; a save made by someone else in the meantime is refused, not overwritten.
 */
export function DashboardPage({ orgId, appId, dashboardId }: { orgId: string; appId: string; dashboardId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const key = [...orgKeys.app(orgId, appId), "dashboard", dashboardId] as const;
  const dashboard = useQuery({ queryKey: key, queryFn: () => api.monitoring.getDashboard({ organizationId: orgId, appId, id: dashboardId }) });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const canEdit = role !== undefined && canManageIssues(role);
  useEndSessionOnUnauthenticated(dashboard.error);
  const [filters, setFilters] = useState<DashboardFilters>();
  const [draft, setDraft] = useState<Draft>();
  const [adding, setAdding] = useState(false);
  const d = dashboard.data?.dashboard;
  const f = filters ?? (d ? filtersFromUrl(typeof window === "undefined" ? "" : window.location.search, d.days) : undefined);

  useEffect(() => {
    if (!f || !d) return;
    const p = new URLSearchParams(window.location.search);
    const put = (k: string, v: string) => (v ? p.set(k, v) : p.delete(k));
    put("days", f.days === d.days ? "" : String(f.days));
    put("release", f.release);
    put("channel", f.channel);
    put("platform", f.platform);
    const next = p.toString() ? `?${p}` : "";
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [f, d]);

  const suggest = (k: string) => ({
    queryKey: [...orgKeys.issues(orgId, appId), "suggest", k, "", f?.days ?? 7],
    queryFn: () => api.monitoring.suggestIssueSearch({ organizationId: orgId, appId, key: k, text: "", days: f?.days ?? 7 }),
    staleTime: 60_000,
    enabled: Boolean(d),
  });
  const releases = useQuery(suggest("release"));
  const channels = useQuery(suggest("channel"));

  const save = useMutation({
    mutationFn: (x: Draft) => api.monitoring.updateDashboard({ organizationId: orgId, appId, id: dashboardId, version: d?.version ?? 0, ...x }),
    onSuccess: (res) => {
      client.setQueryData(key, res);
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"] });
      setDraft(undefined);
      setAdding(false);
    },
  });
  const duplicate = useMutation({
    mutationFn: () => api.monitoring.createDashboard({ organizationId: orgId, appId, name: `${d!.name} copy`.slice(0, 64), days: d!.days, widgets: d!.widgets }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"] });
      if (res.dashboard) router.push(routes.appDashboard(orgId, appId, res.dashboard.id));
    },
  });
  const remove = useMutation({
    mutationFn: () => api.monitoring.deleteDashboard({ organizationId: orgId, appId, id: dashboardId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"] });
      router.push(routes.appDashboards(orgId, appId));
    },
  });

  const header = (title: string) => (
    <PageHeader title={title} description="Every widget is an Explore query; the filters apply to all of them." actions={<StabilityNav orgId={orgId} appId={appId} current="dashboards" />} />
  );
  if (dashboard.isPending) {
    return (
      <div className="space-y-6">
        {header("Dashboard")}
        <Loading label="Loading the dashboard…" />
      </div>
    );
  }
  if (dashboard.isError || !d || !f) {
    return (
      <div className="space-y-6">
        {header("Dashboard")}
        <MonitoringLoadState error={dashboard.error} what="the dashboard" missing="Dashboard not found." onRetry={() => void dashboard.refetch()} retrying={dashboard.isFetching} />
      </div>
    );
  }

  const widgets: WidgetDraft[] = draft?.widgets ?? d.widgets;
  const filter = filterTerms(f);
  const setF = (patch: Partial<DashboardFilters>) => setFilters({ ...f, ...patch });
  const move = (i: number, by: number) => {
    const next = [...widgets];
    const [w] = next.splice(i, 1);
    next.splice(i + by, 0, w!);
    setDraft({ ...draft!, widgets: next });
  };
  const options = (list: string[] | undefined, current: string) => [...new Set([...(list ?? []), current].filter(Boolean))].map((v) => ({ value: v, label: v }));

  return (
    <div className="space-y-5">
      {header(draft ? "Edit dashboard" : d.name)}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={routes.appDashboards(orgId, appId)} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          All dashboards
        </Link>
        {canEdit ? (
          draft ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass.secondary} onClick={() => setAdding(true)} disabled={adding || widgets.length >= 24}>
                Add widget
              </button>
              <button type="button" className={buttonClass.secondary} onClick={() => setDraft(undefined)}>
                Cancel
              </button>
              <button type="button" className={buttonClass.primary} disabled={save.isPending} onClick={() => save.mutate(draft)}>
                Save dashboard
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass.secondary} disabled={duplicate.isPending} onClick={() => duplicate.mutate()}>
                Duplicate
              </button>
              <ConfirmButton label="Delete" confirmLabel="Delete this dashboard" onConfirm={() => remove.mutate()} pending={remove.isPending} />
              <button type="button" className={buttonClass.primary} onClick={() => setDraft({ name: d.name, days: d.days, widgets: d.widgets.map((w) => ({ ...w })) })}>
                Edit
              </button>
            </div>
          )
        ) : null}
      </div>
      {save.isError || duplicate.isError || remove.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {rpcCode(save.error) === "aborted" ? (
            <>
              Someone saved this dashboard since you opened it.{" "}
              <button type="button" className="underline" onClick={() => void dashboard.refetch().then(() => setDraft(undefined))}>
                Reload it
              </button>{" "}
              to see their changes; yours are not saved.
            </>
          ) : (
            actionErrorMessage(save.error ?? duplicate.error ?? remove.error, { permission_denied: "Only owners, admins, developers and release managers edit dashboards." })
          )}
        </p>
      ) : null}
      {draft ? (
        <div className="flex flex-wrap items-end gap-3 rounded-md border bg-card p-4">
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Name
            <input value={draft.name} maxLength={64} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-9 w-64 rounded-md border border-input bg-background px-2.5 text-sm text-foreground" />
          </label>
          <MenuSelect label="Default period" value={String(draft.days)} onValueChange={(v) => setDraft({ ...draft, days: Number(v) })} options={periods.map((p) => ({ value: String(p), label: p === 1 ? "Today" : `Last ${p} days` }))} />
        </div>
      ) : (
        <div role="group" aria-label="Dashboard filters" className="flex flex-wrap gap-2">
          <MenuSelect label="Period" labelStyle="inline" value={String(f.days)} onValueChange={(v) => setF({ days: Number(v) })} options={periods.map((p) => ({ value: String(p), label: p === 1 ? "Today" : `Last ${p} days` }))} />
          <MenuSelect
            label="Release"
            labelStyle="inline"
            value={f.release}
            onValueChange={(v) => setF({ release: v })}
            options={[{ value: "", label: "All" }, ...options(releases.data?.values.map((x) => x.value), f.release)]}
          />
          <MenuSelect
            label="Channel"
            labelStyle="inline"
            value={f.channel}
            onValueChange={(v) => setF({ channel: v })}
            options={[{ value: "", label: "All" }, ...options(channels.data?.values.map((x) => x.value), f.channel)]}
          />
          <MenuSelect
            label="Platform"
            labelStyle="inline"
            value={f.platform}
            onValueChange={(v) => setF({ platform: v })}
            options={[
              { value: "", label: "All" },
              { value: "android", label: "Android" },
              { value: "ios", label: "iOS" },
            ]}
          />
        </div>
      )}
      {adding && draft ? (
        <WidgetForm orgId={orgId} appId={appId} days={draft.days} taken={widgets.map((w) => w.id)} onAdd={(w) => { setDraft({ ...draft, widgets: [...widgets, w] }); setAdding(false); }} onCancel={() => setAdding(false)} />
      ) : null}
      {widgets.length === 0 ? (
        <EmptyState title="No widgets yet.">{canEdit ? "Edit the dashboard and add a widget, or add one from Explore." : "Someone who manages issues can add widgets."}</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {widgets.map((w, i) => (
            <DashboardWidgetCard
              key={w.id}
              orgId={orgId}
              appId={appId}
              widget={w}
              days={draft ? draft.days : f.days}
              filter={draft ? "" : filter}
              tools={
                draft ? (
                  <>
                    <button type="button" aria-label={`Move ${w.title} earlier`} disabled={i === 0} onClick={() => move(i, -1)} className="grid size-8 place-items-center rounded-md border text-muted-foreground hover:text-foreground disabled:opacity-40">
                      <ArrowUp aria-hidden className="size-4" />
                    </button>
                    <button type="button" aria-label={`Move ${w.title} later`} disabled={i === widgets.length - 1} onClick={() => move(i, 1)} className="grid size-8 place-items-center rounded-md border text-muted-foreground hover:text-foreground disabled:opacity-40">
                      <ArrowDown aria-hidden className="size-4" />
                    </button>
                    <MenuSelect label={`Width of ${w.title}`} labelStyle="hidden" value={String(w.width)} onValueChange={(v) => setDraft({ ...draft, widgets: widgets.map((x, j) => (j === i ? { ...x, width: Number(v) } : x)) })} options={widths} triggerClassName="h-8 min-w-24" />
                    <button type="button" aria-label={`Remove ${w.title}`} onClick={() => setDraft({ ...draft, widgets: widgets.filter((_, j) => j !== i) })} className="ml-auto grid size-8 place-items-center rounded-md border text-muted-foreground hover:text-destructive">
                      <X aria-hidden className="size-4" />
                    </button>
                  </>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
      {!draft ? (
        <p className="text-xs text-muted-foreground">
          {d.updatedBy ? `Last saved by ${d.updatedBy}. ` : ""}Everyone in the organization who can see monitoring sees this dashboard.
        </p>
      ) : null}
    </div>
  );
}
