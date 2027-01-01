"use client";

import type { IssueEvent, Tracker } from "@patchpilot/api/customer";
import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Loading } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { shortSha, trackerLabel, trackerUrl } from "../../code-link-rules";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { SectionCard } from "./event-sections";

/** The event's in-app frame files, the failing frame first, as GetIssueCode takes them. */
export function inAppFiles(event: Pick<IssueEvent, "exceptions">): string[] {
  return (event.exceptions[0]?.frames ?? []).filter((f) => f.inApp && f.file).map((f) => f.file).slice(0, 50);
}

const inputClass =
  "h-9 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * The code side of an issue (ADR-0052): suspect commits from the event's build, the owner ownership rules suggest,
 * and tracker issues to create (a prefilled link in the tracker's own page) or link. Commit subjects, author names and
 * links are member input, shown as plain text.
 */
export function IssueCode({
  orgId,
  appId,
  number,
  event,
  trackers,
  title,
  canManage,
  assigneeId,
}: {
  orgId: string;
  appId: string;
  number: number;
  event: IssueEvent;
  trackers: Tracker[];
  title: string;
  canManage: boolean;
  assigneeId: string;
}) {
  const client = useQueryClient();
  const files = inAppFiles(event);
  const type = event.exceptions[0]?.type ?? "";
  const base = [...orgKeys.issues(orgId, appId), "code", number] as const;
  const code = useQuery({
    queryKey: [...base, event.id],
    queryFn: () =>
      api.monitoring.getIssueCode({ organizationId: orgId, appId, number, platform: event.platform, appVersion: event.appVersion, appBuild: event.appBuild, files, type }),
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: base });
    void client.invalidateQueries({ queryKey: [...orgKeys.issues(orgId, appId), "activity", number] });
  };
  const [url, setUrl] = useState("");
  const id = useId();
  const add = useMutation({
    mutationFn: () => api.monitoring.addIssueLink({ organizationId: orgId, appId, number, url: url.trim() }),
    onSuccess: () => {
      setUrl("");
      refresh();
    },
  });
  const remove = useMutation({ mutationFn: (linkId: string) => api.monitoring.removeIssueLink({ organizationId: orgId, appId, number, id: linkId }), onSuccess: refresh });
  const assign = useMutation({
    mutationFn: (who: string) => api.monitoring.setIssueAssignee({ organizationId: orgId, appId, numbers: [number], assigneeId: who }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) }),
  });

  if (code.isPending) return <Loading label="Loading code links…" shape="text" />;
  if (code.isError) {
    return <MonitoringLoadState error={code.error} what="this issue's code links" missing="Issue not found." onRetry={() => void code.refetch()} retrying={code.isFetching} />;
  }
  const c = code.data;
  const body = `${title}\n\nPatchPilot issue #${number}: ${typeof window === "undefined" ? "" : window.location.href}`;
  return (
    <SectionCard id="code" title="Code">
      <div className="divide-y">
        <div className="space-y-2 px-4 py-3">
          <h3 className="text-sm font-medium">Suspect commits</h3>
          {!c.hasCommits ? (
            <p className="text-sm text-muted-foreground">
              No commits were uploaded for {event.appVersion || "this version"} ({event.appBuild || "this build"}). Upload them from CI with{" "}
              <code className="break-all">patchpilot monitor commits</code>.
            </p>
          ) : c.suspects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No commit of this build changed a file in this stack.</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">A suggestion: commits of this build that changed a file in the stack, the highest frame first.</p>
              <ul className="space-y-2">
                {c.suspects.map((s) => (
                  <li key={s.commit?.sha} className="grid gap-x-3 gap-y-0.5 text-sm sm:grid-cols-[auto_1fr_auto]">
                    <span className="font-mono text-[13px]">{shortSha(s.commit?.sha ?? "")}</span>
                    <span className="min-w-0 break-words">{s.commit?.subject}</span>
                    <span className="text-muted-foreground">{s.commit?.author}</span>
                    <span className="font-mono text-xs break-all text-muted-foreground sm:col-span-3">{s.file}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="space-y-2 px-4 py-3">
          <h3 className="text-sm font-medium">Owner</h3>
          {c.ownerId ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span>{c.ownerName}</span>
              <code className="text-xs break-all text-muted-foreground">{c.ownerRule}</code>
              {canManage && assigneeId !== c.ownerId ? (
                <button type="button" className={buttonClass.secondary} disabled={assign.isPending} onClick={() => assign.mutate(c.ownerId)}>
                  Assign to {c.ownerName}
                </button>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No ownership rule matches this stack. Owners and admins add rules under Code links on the Stability page.</p>
          )}
          {assign.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {actionErrorMessage(assign.error, {})}
            </p>
          ) : null}
        </div>
        <div className="space-y-3 px-4 py-3">
          <h3 className="text-sm font-medium">Tracker</h3>
          {trackers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {trackers.map((t, i) => (
                <a key={i} href={trackerUrl(t, title, body)} target="_blank" rel="noopener noreferrer" className={buttonClass.secondary}>
                  Create {trackerLabel(t)} issue
                  <ExternalLink aria-hidden className="size-4" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ))}
            </div>
          ) : null}
          {c.links.length > 0 ? (
            <ul className="space-y-1.5">
              {c.links.map((l) => (
                <li key={l.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 break-all text-primary underline-offset-4 hover:underline">
                    {l.url}
                  </a>
                  <span className="text-xs text-muted-foreground">linked by {l.createdByName || "a former member"}</span>
                  {canManage ? (
                    <button
                      type="button"
                      className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(l.id)}
                      aria-label={`Remove link ${l.url}`}
                    >
                      Remove
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No tracker issue is linked.</p>
          )}
          {canManage ? (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                add.mutate();
              }}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor={id}>Link an issue</Label>
                <input id={id} type="url" inputMode="url" required placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} />
              </div>
              <button type="submit" className={buttonClass.secondary} disabled={add.isPending || !url.trim()}>
                Link
              </button>
            </form>
          ) : null}
          {add.isError || remove.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {actionErrorMessage(add.error ?? remove.error, {})}
            </p>
          ) : null}
        </div>
      </div>
    </SectionCard>
  );
}
