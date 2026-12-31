"use client";

import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { Loading, Section } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { routes } from "../../../../../../../routes";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { IssueStateBadge } from "../../issue-state";
import { MonitoringLoadState } from "../../monitoring-load-state";

/**
 * Issues that look like this one (ListSimilarIssues): the same type with the same culprit or message, each saying
 * which. Roles that manage issues can merge one into this issue.
 */
export function SimilarIssues({ orgId, appId, number, canManage }: { orgId: string; appId: string; number: number; canManage: boolean }) {
  const client = useQueryClient();
  const similar = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), "similar"],
    queryFn: () => api.monitoring.listSimilarIssues({ organizationId: orgId, appId, number }),
  });
  const merge = useMutation({
    mutationFn: (other: number) => api.monitoring.mergeIssues({ organizationId: orgId, appId, target: number, numbers: [other] }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) }),
  });
  if (similar.isPending) return <Loading label="Looking for similar issues…" shape="rows" />;
  if (similar.isError) {
    return <MonitoringLoadState error={similar.error} what="similar issues" missing="Issue not found." onRetry={() => void similar.refetch()} retrying={similar.isFetching} />;
  }
  if (similar.data.issues.length === 0) return null;
  return (
    <Section id="similar" title="Similar issues" description="Issues of the same type with the same culprit or message. Merge one when it is the same problem.">
      <ul className="max-w-3xl divide-y rounded-xl border bg-card">
        {similar.data.issues.map((s) => (
          <li key={s.number} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <Link href={routes.appIssue(orgId, appId, s.number)} className="font-medium underline-offset-4 hover:underline">
              <span className="font-mono text-[13px] text-muted-foreground">#{s.number}</span> <DeviceText>{s.type}</DeviceText>
            </Link>
            <IssueStateBadge state={s.state} />
            <span className="text-xs text-muted-foreground">{s.sameCulprit && s.sameMessage ? "Same culprit and message" : s.sameCulprit ? "Same culprit" : "Same message"}</span>
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">{Number(s.events).toLocaleString("en-US")} events</span>
            {canManage ? <ConfirmButton label="Merge into this issue" confirmLabel={`Merge #${s.number} here`} onConfirm={() => merge.mutate(s.number)} pending={merge.isPending} /> : null}
            {s.culprit ? <DeviceText className="block w-full truncate font-mono text-xs text-muted-foreground">{s.culprit}</DeviceText> : null}
          </li>
        ))}
      </ul>
      {merge.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {actionErrorMessage(merge.error, {})}
        </p>
      ) : null}
    </Section>
  );
}
