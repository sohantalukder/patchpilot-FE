"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { EmptyState, Loading, PageHeader, Section, panelClass } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { formatDateTime } from "../../../../../../../dates";
import { listOrganizations, organizationsKey } from "../../../../../../../organization-list-query";
import { canDeleteMonitoringRecords } from "../../../../../../../permissions";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { bySession } from "../../issue-rules";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { StabilityNav } from "../../stability-nav";

const kindTone = { session: "info", error: "danger", log: "neutral" } as const;

/**
 * One installation's sessions, errors and logs, newest first and grouped by session. Errors link to their issue.
 * Owners and admins can delete its records; counts already added to issues stay.
 */
export function InstallationRecords({ orgId, appId, installation }: { orgId: string; appId: string; installation: string }) {
  const client = useQueryClient();
  const records = useQuery({
    queryKey: orgKeys.monitoredInstallation(orgId, appId, installation),
    queryFn: () => api.monitoring.getInstallationRecords({ organizationId: orgId, appId, installation }),
  });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const del = useMutation({
    mutationFn: () => api.monitoring.deleteInstallationRecords({ organizationId: orgId, appId, installation }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.monitoredInstallations(orgId, appId) }),
  });
  useEndSessionOnUnauthenticated(records.error);
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;

  let body;
  if (records.isPending) {
    body = <Loading label="Loading records…" />;
  } else if (records.isError) {
    body = <MonitoringLoadState error={records.error} what="this installation's records" missing="Installation not found." onRetry={() => void records.refetch()} retrying={records.isFetching} />;
  } else if (records.data.entries.length === 0) {
    body = <EmptyState title="No records stored.">This installation has no sessions, errors or logs in the plan&apos;s days, or they were deleted.</EmptyState>;
  } else {
    body = (
      <div className="space-y-4">
        {bySession(records.data.entries).map((g, gi) => (
          <section key={gi} aria-label={g.sessionId ? `Session ${g.sessionId}` : "No session"} className={panelClass}>
            <h3 className="border-b px-4 py-2.5 text-xs text-muted-foreground">
              {g.sessionId ? (
                <>
                  Session <DeviceText className="font-mono">{g.sessionId}</DeviceText>
                </>
              ) : (
                "No session"
              )}
            </h3>
            <ol className="divide-y">
              {g.entries.map((e, i) => {
                const at = formatDateTime(e.time);
                return (
                  <li key={i} className="grid gap-x-3 gap-y-1 px-4 py-2.5 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{at ? <time dateTime={at.iso}>{at.text}</time> : null}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={kindTone[e.kind as keyof typeof kindTone] ?? "neutral"}>{e.kind === "session" ? "Session" : e.kind === "error" ? "Error" : "Log"}</Badge>
                        {e.title ? <DeviceText className="font-medium">{e.title}</DeviceText> : null}
                        {e.kind === "error" && e.issueNumber > 0 ? (
                          <Link href={routes.appIssue(orgId, appId, e.issueNumber)} className="text-xs underline-offset-4 hover:underline">
                            Issue #{e.issueNumber}
                          </Link>
                        ) : null}
                        {e.appVersion ? <DeviceText className="font-mono text-xs text-muted-foreground">{e.appVersion}</DeviceText> : null}
                      </div>
                      {e.text ? <DeviceText className="mt-0.5 block break-words whitespace-pre-wrap">{e.text}</DeviceText> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        {records.data.entries.length >= 300 ? <p className="text-xs text-muted-foreground">The newest 300 records.</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link href={routes.appInstallations(orgId, appId)} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          ← Find another installation
        </Link>
        <PageHeader
          title={
            <>
              Installation <DeviceText className="font-mono">{installation}</DeviceText>
            </>
          }
          description="Its sessions, errors and logs, newest first. Times are what the device reported."
          actions={<StabilityNav orgId={orgId} appId={appId} current="installations" />}
        />
      </div>
      <Section id="records" title="Records" description="Grouped by session.">
        {body}
      </Section>
      {role !== undefined && canDeleteMonitoringRecords(role) ? (
        <Section id="delete" title="Delete this installation's records" description="For a user who asked to be forgotten. Records are deleted within a day; counts already added to issues stay.">
          {del.isSuccess ? (
            <p role="status" className="text-sm">
              Deletion requested. The records go within a day.
            </p>
          ) : (
            <div className="space-y-2">
              <ConfirmButton label="Delete records" confirmLabel="Delete this installation's records" onConfirm={() => del.mutate()} pending={del.isPending} />
              {del.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {actionErrorMessage(del.error, { permission_denied: "Only owners and admins delete an installation's records." })}
                </p>
              ) : null}
            </div>
          )}
        </Section>
      ) : null}
    </div>
  );
}
