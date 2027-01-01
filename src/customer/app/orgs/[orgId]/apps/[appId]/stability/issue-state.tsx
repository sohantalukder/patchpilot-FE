"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@patchpilot/ui/components/dropdown-menu";
import { Bookmark, ChevronDown } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { listMembers, orgKeys } from "../../../queries";
import { conditionalActions, priorities, priorityLabel, stateActions, stateLabel, substatusLabel, type IssueState } from "./issue-rules";

/** An issue's state as a worded badge. */
export function IssueStateBadge({ state }: { state: string }) {
  const s = stateLabel(state);
  return <Badge variant={s.tone}>{s.label}</Badge>;
}

/** What an open issue did lately (new, escalating, regressed); nothing for ongoing or closed issues. */
export function SubstatusBadge({ issue }: { issue: { substatus: string; state: string } }) {
  const s = substatusLabel(issue);
  return s ? <Badge variant={s.tone}>{s.label}</Badge> : null;
}

/** An issue's priority as a worded badge. */
export function IssuePriorityBadge({ priority }: { priority: string }) {
  const p = priorityLabel(priority);
  return <Badge variant={p.tone}>{p.label} priority</Badge>;
}

/** Changes one issue's priority (SetIssuePriority) and refetches the app's issues. */
export function IssuePrioritySelect({ orgId, appId, number, current }: { orgId: string; appId: string; number: number; current: string }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (priority: string) => api.monitoring.setIssuePriority({ organizationId: orgId, appId, number, priority }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) }),
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <MenuSelect
        label="Priority"
        labelStyle="inline"
        value={set.isPending ? set.variables : current}
        disabled={set.isPending}
        onValueChange={(v) => set.mutate(v)}
        options={[...priorities]}
        triggerClassName="min-w-28"
      />
      {set.isError ? (
        <span role="alert" className="text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners, admins, developers and release managers change priority." })}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Assigns issues to a member of the organization, or to nobody (SetIssueAssignee, up to 100 numbers), and refetches
 * the app's issues. With no current assignee known (a selection), it starts on "Assign to…" and does nothing until picked.
 */
export function IssueAssigneeSelect({ orgId, appId, numbers, current, onDone }: {
  orgId: string;
  appId: string;
  numbers: number[];
  current?: string;
  onDone?: () => void;
}) {
  const client = useQueryClient();
  const members = useQuery({ queryKey: orgKeys.members(orgId), queryFn: () => listMembers(orgId) });
  const set = useMutation({
    mutationFn: (assigneeId: string) => api.monitoring.setIssueAssignee({ organizationId: orgId, appId, numbers, assigneeId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) });
      onDone?.();
    },
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <MenuSelect
        label="Assignee"
        labelStyle="inline"
        value={set.isPending ? set.variables : (current ?? "pick")}
        placeholder="Assign to…"
        disabled={set.isPending || members.isPending || numbers.length === 0}
        onValueChange={(v) => set.mutate(v)}
        options={[
          { value: "", label: "Nobody" },
          ...(members.data ?? []).map((m) => ({ value: m.identityId, label: m.displayName || m.email })),
        ]}
        triggerClassName="min-w-40 max-w-56"
      />
      {set.isError ? (
        <span role="alert" className="text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners, admins, developers and release managers assign issues." })}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Merges the selected issues into the one with the most events (MergeIssues), after a confirmation; the others'
 * numbers lead to it from then on.
 */
export function IssueMergeButton({ orgId, appId, issues, onDone }: {
  orgId: string;
  appId: string;
  issues: { number: number; totalEvents: bigint }[];
  onDone?: (merged: number) => void;
}) {
  const client = useQueryClient();
  const target = [...issues].sort((a, b) => Number(b.totalEvents - a.totalEvents) || a.number - b.number)[0];
  const merge = useMutation({
    mutationFn: () =>
      api.monitoring.mergeIssues({ organizationId: orgId, appId, target: target!.number, numbers: issues.filter((i) => i !== target).map((i) => i.number) }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) });
      onDone?.(res.merged);
    },
  });
  if (issues.length < 2 || !target) return null;
  return (
    <>
      <ConfirmButton label="Merge" confirmLabel={`Merge into #${target.number}`} onConfirm={() => merge.mutate()} pending={merge.isPending} />
      {merge.isError ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {actionErrorMessage(merge.error, { permission_denied: "Only owners, admins, developers and release managers merge issues." })}
        </p>
      ) : null}
    </>
  );
}

/** Bookmarks an issue for the signed-in member, or removes the bookmark (SetIssueBookmark). */
export function IssueBookmarkButton({ orgId, appId, number, bookmarked }: { orgId: string; appId: string; number: number; bookmarked: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (on: boolean) => api.monitoring.setIssueBookmark({ organizationId: orgId, appId, number, bookmarked: on }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) }),
  });
  const on = set.isPending ? set.variables : bookmarked;
  return (
    <button type="button" aria-pressed={on} disabled={set.isPending} onClick={() => set.mutate(!on)} className={buttonClass.secondary}>
      <Bookmark aria-hidden className={`size-4 ${on ? "fill-current" : ""}`} />
      {on ? "Bookmarked" : "Bookmark"}
    </button>
  );
}

/**
 * Resolve, Ignore and Reopen for some issues (SetIssueState, up to 100 numbers). Hides the change to the state they
 * all already have. Refetches the app's issues afterwards and says how many changed.
 */
export function IssueStateButtons({ orgId, appId, numbers, current, onDone }: {
  orgId: string;
  appId: string;
  numbers: number[];
  /** The state every one of them has, when known, so that button can be left out. */
  current?: string;
  onDone?: (changed: number) => void;
}) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: ({ state, options }: { state: IssueState; options?: (typeof conditionalActions)[number]["options"] }) =>
      api.monitoring.setIssueState({ organizationId: orgId, appId, numbers, state, ...options }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) });
      onDone?.(res.changed);
    },
  });
  return (
    <>
      {stateActions
        .filter((a) => a.state !== current)
        .map((a) => (
          <button key={a.state} type="button" disabled={set.isPending || numbers.length === 0} onClick={() => set.mutate({ state: a.state })} className={buttonClass.secondary}>
            {a.label}
          </button>
        ))}
      <DropdownMenu>
        <DropdownMenuTrigger className={buttonClass.secondary} disabled={set.isPending || numbers.length === 0}>
          With a condition <ChevronDown aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {conditionalActions.map((a) => (
            <DropdownMenuItem key={a.label} onSelect={() => set.mutate({ state: a.state, options: a.options })}>
              {a.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {set.isError ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners, admins, developers and release managers change issue states." })}
        </p>
      ) : null}
    </>
  );
}

/** Takes the selected issues off "For review" (MarkIssuesReviewed) until they regress, and refetches the app's issues. */
export function MarkReviewedButton({ orgId, appId, numbers, onDone }: { orgId: string; appId: string; numbers: number[]; onDone?: (marked: number) => void }) {
  const client = useQueryClient();
  const mark = useMutation({
    mutationFn: () => api.monitoring.markIssuesReviewed({ organizationId: orgId, appId, numbers }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: orgKeys.issues(orgId, appId) });
      onDone?.(res.marked);
    },
  });
  return (
    <>
      <button type="button" disabled={mark.isPending || numbers.length === 0} onClick={() => mark.mutate()} className={buttonClass.secondary}>
        Mark reviewed
      </button>
      {mark.isError ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {actionErrorMessage(mark.error, { permission_denied: "Only owners, admins, developers and release managers mark issues reviewed." })}
        </p>
      ) : null}
    </>
  );
}
