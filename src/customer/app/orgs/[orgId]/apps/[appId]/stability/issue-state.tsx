"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { stateActions, stateLabel, type IssueState } from "./issue-rules";

/** An issue's state as a worded badge. */
export function IssueStateBadge({ state }: { state: string }) {
  const s = stateLabel(state);
  return <Badge variant={s.tone}>{s.label}</Badge>;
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
    mutationFn: (state: IssueState) => api.monitoring.setIssueState({ organizationId: orgId, appId, numbers, state }),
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
          <button key={a.state} type="button" disabled={set.isPending || numbers.length === 0} onClick={() => set.mutate(a.state)} className={buttonClass.secondary}>
            {a.label}
          </button>
        ))}
      {set.isError ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners, admins, developers and release managers change issue states." })}
        </p>
      ) : null}
    </>
  );
}
