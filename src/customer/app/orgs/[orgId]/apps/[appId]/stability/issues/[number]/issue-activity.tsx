"use client";

import type { Issue, IssueActivityEntry } from "@patchpilot/api/customer";
import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Loading, Section } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../../../action-error";
import { api } from "../../../../../../../api";
import { formatRelative } from "../../../../../../../dates";
import { useMe } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { activityLine } from "../../issue-rules";

/** The longest comment, as the API takes it. */
const maxComment = 4000;

/** When it happened, relative, with the full time on hover. */
function When({ entry }: { entry: Pick<IssueActivityEntry, "createTime"> }) {
  const at = formatRelative(entry.createTime);
  return at ? (
    <time dateTime={at.iso} title={at.full} className="text-xs text-muted-foreground">
      {at.text}
    </time>
  ) : null;
}

/**
 * An issue's history, oldest first: first seen and the last regression from the issue itself, then every state,
 * priority and assignee change and every comment. Any member who reads monitoring may comment and delete their own
 * comments. Comments are member input, shown as plain text.
 */
export function IssueActivity({ orgId, appId, issue }: { orgId: string; appId: string; issue: Pick<Issue, "number" | "firstSeenTime" | "regressedTime"> }) {
  const client = useQueryClient();
  const me = useMe();
  const key = [...orgKeys.issues(orgId, appId), "activity", issue.number] as const;
  const activity = useQuery({ queryKey: key, queryFn: () => api.monitoring.listIssueActivity({ organizationId: orgId, appId, number: issue.number }) });
  const [body, setBody] = useState("");
  const id = useId();
  const add = useMutation({
    mutationFn: () => api.monitoring.addIssueComment({ organizationId: orgId, appId, number: issue.number, body }),
    onSuccess: () => {
      setBody("");
      void client.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: (commentId: string) => api.monitoring.deleteIssueComment({ organizationId: orgId, appId, id: commentId }),
    onSuccess: () => void client.invalidateQueries({ queryKey: key }),
  });
  const firstSeen = formatRelative(issue.firstSeenTime);
  const regressed = formatRelative(issue.regressedTime);
  return (
    <Section id="activity" title="Activity" description="Changes to this issue and comments from your team.">
      {activity.isPending ? (
        <Loading label="Loading activity…" shape="rows" />
      ) : activity.isError ? (
        <MonitoringLoadState error={activity.error} what="this issue's activity" missing="Issue not found." onRetry={() => void activity.refetch()} retrying={activity.isFetching} />
      ) : (
        <ol className="max-w-2xl space-y-3">
          {firstSeen ? (
            <li className="text-sm">
              First seen <time dateTime={firstSeen.iso} title={firstSeen.full}>{firstSeen.text}</time>
            </li>
          ) : null}
          {activity.data.entries.map((e) =>
            e.kind === "comment" ? (
              <li key={e.id} className="rounded-lg border bg-card px-4 py-3">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-medium">{e.actorName || "A former member"}</span>
                  <When entry={e} />
                  {me?.identityId === e.actorId ? (
                    <button
                      type="button"
                      className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(e.id)}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
                <p className="mt-1 text-sm break-words whitespace-pre-wrap">{e.body}</p>
              </li>
            ) : (
              <li key={e.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span>{activityLine(e)}</span>
                <When entry={e} />
              </li>
            ),
          )}
          {regressed ? (
            <li className="text-sm">
              Last regressed <time dateTime={regressed.iso} title={regressed.full}>{regressed.text}</time>
            </li>
          ) : null}
        </ol>
      )}
      <form
        className="mt-5 max-w-2xl space-y-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (body.trim()) add.mutate();
        }}
      >
        <Label htmlFor={id}>Add a comment</Label>
        <textarea
          id={id}
          value={body}
          onChange={(ev) => setBody(ev.target.value)}
          maxLength={maxComment}
          rows={3}
          disabled={add.isPending}
          className="block w-full rounded-md border bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
        />
        <button type="submit" className={buttonClass.primary} disabled={add.isPending || body.trim() === ""}>
          Comment
        </button>
        {add.isError || remove.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage((add.error ?? remove.error)!, {})}
          </p>
        ) : null}
      </form>
    </Section>
  );
}
