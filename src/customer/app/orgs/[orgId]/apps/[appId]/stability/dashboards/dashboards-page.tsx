"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { listOrganizations, organizationsKey } from "../../../../../../organization-list-query";
import { canManageIssues } from "../../../../../../permissions";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";

/** The dashboards a member can start from, as CreateDashboard names them. */
export const templates = [
  { id: "session-health", name: "Mobile session health", about: "Crash-free sessions, sessions by release and how they ended." },
  { id: "errors", name: "Errors overview", about: "Errors, fatal errors and error logs, by type, release and device." },
  { id: "performance", name: "App performance", about: "HTTP calls and screen loads from traces: p95 times and the slowest." },
];

/** A new dashboard: from a template, or blank with a name. Roles that manage issues; the API checks the same. */
function NewDashboard({ orgId, appId }: { orgId: string; appId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();
  const create = useMutation({
    mutationFn: (x: { template?: string; name?: string }) => api.monitoring.createDashboard({ organizationId: orgId, appId, ...x }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"] });
      if (res.dashboard) router.push(routes.appDashboard(orgId, appId, res.dashboard.id));
    },
  });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={buttonClass.primary}>New dashboard</PopoverTrigger>
      <PopoverContent align="end" className="w-96 space-y-3">
        <p className="text-sm font-medium">Start from a template</p>
        <ul className="space-y-1">
          {templates.map((t) => (
            <li key={t.id}>
              <button type="button" disabled={create.isPending} onClick={() => create.mutate({ template: t.id })} className="w-full rounded-md px-3 py-2 text-left hover:bg-accent">
                <span className="block text-sm font-medium">{t.name}</span>
                <span className="block text-xs text-muted-foreground">{t.about}</span>
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex items-end gap-2 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate({ name: name.trim() });
          }}
        >
          <label htmlFor={nameId} className="grid flex-1 gap-1 text-xs font-medium text-muted-foreground">
            Or a blank one named
            <input id={nameId} value={name} maxLength={64} onChange={(e) => setName(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground" />
          </label>
          <button type="submit" className={buttonClass.secondary} disabled={create.isPending || !name.trim()}>
            Create
          </button>
        </form>
        {create.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(create.error, { aborted: "An app keeps at most 50 dashboards; delete one first." })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** An app's dashboards, shared with every member who can see monitoring (ADR-0047). */
export function DashboardsPage({ orgId, appId }: { orgId: string; appId: string }) {
  const list = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"], queryFn: () => api.monitoring.listDashboards({ organizationId: orgId, appId }) });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const canEdit = role !== undefined && canManageIssues(role);
  useEndSessionOnUnauthenticated(list.error);

  let body;
  if (list.isPending) {
    body = <Loading label="Loading dashboards…" />;
  } else if (list.isError) {
    body = <MonitoringLoadState error={list.error} what="the dashboards" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  } else if (list.data.dashboards.length === 0) {
    body = (
      <EmptyState title="No dashboards yet.">
        {canEdit ? "Start from a template with New dashboard, or save an Explore query to one." : "Someone who manages issues can make the first one."}
      </EmptyState>
    );
  } else {
    body = (
      <ul aria-label="Dashboards" className="divide-y rounded-md border bg-card">
        {list.data.dashboards.map((d) => {
          const saved = formatRelative(d.updateTime);
          return (
            <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
              <Link href={routes.appDashboard(orgId, appId, d.id)} className="font-medium underline-offset-4 hover:underline">
                {d.name}
              </Link>
              <span className="text-sm text-muted-foreground">
                {d.widgetCount} {d.widgetCount === 1 ? "widget" : "widgets"}
                {saved ? (
                  <>
                    {" · saved "}
                    <time dateTime={saved.iso} title={saved.full}>
                      {saved.text}
                    </time>
                    {d.updatedBy ? ` by ${d.updatedBy}` : ""}
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboards" description="Widgets built from Explore queries, shared with everyone who can see monitoring." actions={<StabilityNav orgId={orgId} appId={appId} current="dashboards" />} />
      {canEdit ? (
        <div className="flex justify-end">
          <NewDashboard orgId={orgId} appId={appId} />
        </div>
      ) : null}
      {body}
    </div>
  );
}
