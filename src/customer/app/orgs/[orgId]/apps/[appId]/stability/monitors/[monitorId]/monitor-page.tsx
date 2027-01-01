"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { DetailList, Loading, PageHeader } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { formatRelative } from "../../../../../../../dates";
import { listOrganizations, organizationsKey } from "../../../../../../../organization-list-query";
import { canManageIssues } from "../../../../../../../permissions";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { formatValue } from "../../explore/explore-fields";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { FiringTable } from "../firing-table";
import { MetricPreview } from "../metric-preview";
import { conditionText, draftOf, fieldsOf, measureLabel, minutesLabel, statusOf, targetText } from "../monitor-rules";
import { targetsKey } from "../monitors-page";

/**
 * One monitor (ADR-0048): its status since when, a number monitor's measure over 2 days against its levels, its
 * history and its settings. Roles that manage issues mute, edit and delete it.
 */
export function MonitorPage({ orgId, appId, monitorId }: { orgId: string; appId: string; monitorId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const key = [...orgKeys.app(orgId, appId), "monitor", monitorId] as const;
  const monitor = useQuery({ queryKey: key, queryFn: () => api.monitoring.getMonitor({ organizationId: orgId, appId, id: monitorId }) });
  const targets = useQuery({ queryKey: targetsKey(orgId), queryFn: () => api.monitoring.getMonitorTargets({ organizationId: orgId }) });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const canEdit = role !== undefined && canManageIssues(role);
  useEndSessionOnUnauthenticated(monitor.error);
  const m = monitor.data?.monitor;
  const mute = useMutation({
    mutationFn: (muted: boolean) => api.monitoring.updateMonitor({ organizationId: orgId, appId, id: monitorId, version: m!.version, fields: fieldsOf({ ...draftOf(m), muted }) }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.app(orgId, appId) }),
  });
  const remove = useMutation({
    mutationFn: () => api.monitoring.deleteMonitor({ organizationId: orgId, appId, id: monitorId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: orgKeys.app(orgId, appId) });
      router.push(routes.appMonitors(orgId, appId));
    },
  });

  const back = (
    <Link href={routes.appMonitors(orgId, appId)} className="underline-offset-4 hover:underline">
      Monitors
    </Link>
  );
  if (monitor.isPending) return <Loading label="Loading the monitor…" />;
  if (monitor.isError || !m?.fields) {
    return (
      <div className="space-y-6">
        <PageHeader title="Monitor" description={back} />
        <MonitoringLoadState error={monitor.error} what="the monitor" missing="This monitor doesn't exist, or was deleted." onRetry={() => void monitor.refetch()} retrying={monitor.isFetching} />
      </div>
    );
  }
  const f = m.fields;
  const status = statusOf(m);
  const since = formatRelative(m.levelTime);
  const saved = formatRelative(m.updateTime);
  const x = f.metric;
  const issue = f.issue;
  const details = [
    { label: "Watches", value: conditionText(f) },
    ...(x
      ? [
          { label: "Critical", value: `${x.above ? "above" : "below"} ${formatValue(x.measure, x.critical, x.dataset)}` },
          ...(x.warning !== undefined ? [{ label: "Warning", value: `${x.above ? "above" : "below"} ${formatValue(x.measure, x.warning, x.dataset)}` }] : []),
          { label: "Resolves", value: x.resolve !== undefined ? `${x.above ? "below" : "above"} ${formatValue(x.measure, x.resolve, x.dataset)}` : "when past the first level again" },
          { label: "Minimum sample", value: x.minRows.toLocaleString("en-US") },
        ]
      : []),
    { label: "Sends to", value: targetText(f, targets.data) },
    { label: "Quiet period", value: `${minutesLabel(f.quietMinutes)} ${issue ? "per issue" : "per level"}` },
    { label: "Saved", value: saved ? `${saved.text}${m.updatedBy ? ` by ${m.updatedBy}` : ""}` : "" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={f.name}
        description={back}
        actions={
          canEdit ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass.secondary} disabled={mute.isPending} onClick={() => mute.mutate(!f.muted)}>
                {f.muted ? "Unmute" : "Mute"}
              </button>
              <Link href={routes.appMonitorEdit(orgId, appId, monitorId)} className={buttonClass.secondary}>
                Edit
              </Link>
              <ConfirmButton label="Delete" confirmLabel="Delete monitor and history" onConfirm={() => remove.mutate()} pending={remove.isPending} />
            </div>
          ) : undefined
        }
      />
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant={status.tone}>{status.label}</Badge>
        {since && x && !f.muted ? (
          <span className="text-muted-foreground">
            since{" "}
            <time dateTime={since.iso} title={since.full}>
              {since.text}
            </time>
          </span>
        ) : null}
        {f.muted ? <span className="text-muted-foreground">Not checked until someone unmutes it.</span> : null}
      </p>
      {mute.isError || remove.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(mute.error ?? remove.error, { aborted: "Someone saved this monitor since you opened it. Reload to see the latest." })}
        </p>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0 space-y-4">
          {x ? (
            <section aria-label="Measure" className="space-y-3 rounded-md border bg-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  {measureLabel(x.dataset, x.measure)}, {minutesLabel(x.windowMinutes)} windows
                </h2>
                <Link href={`${routes.appExplore(orgId, appId)}?${new URLSearchParams({ d: x.dataset, m: x.measure, q: x.query, days: "1" })}`} className="text-xs text-muted-foreground underline-offset-4 hover:underline">
                  Open in Explore
                </Link>
              </div>
              <MetricPreview orgId={orgId} appId={appId} dataset={x.dataset} measure={x.measure} query={x.query} critical={x.critical} warning={x.warning} />
              <p className="text-xs text-muted-foreground">Dashed: the warning and critical levels. The chart is hourly; the monitor reads its own window every minute.</p>
            </section>
          ) : null}
          <section aria-labelledby="history" className="space-y-3">
            <h2 id="history" className="text-sm font-semibold">
              History
            </h2>
            <FiringTable orgId={orgId} appId={appId} monitorId={monitorId} measure={x?.measure} dataset={x?.dataset} />
          </section>
        </div>
        <aside aria-label="Monitor details">
          <DetailList title="Details" items={details} />
        </aside>
      </div>
    </div>
  );
}
