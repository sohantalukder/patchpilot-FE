"use client";

import type { App } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonVariants } from "@patchpilot/ui/components/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";

/** For an app waiting to be deleted (only owners list these): the purge date and a Restore button on one line. */
export function RestoreApp({ orgId, app }: { orgId: string; app: App }) {
  const client = useQueryClient();
  const restore = useMutation({
    mutationFn: () => api.apps.restoreApp({ organizationId: orgId, appId: app.id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["org", orgId] }),
  });
  const when = formatTimestamp(app.deleteTime);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="warning">
        Deletes{" "}
        {when ? (
          <time dateTime={when.iso} className="tabular-nums">
            {when.text}
          </time>
        ) : (
          "soon"
        )}
      </Badge>
      <button
        type="button"
        className={buttonVariants({ variant: "outline", size: "sm" })}
        aria-label={`Restore ${app.name}`}
        disabled={restore.isPending}
        onClick={() => restore.mutate()}
      >
        {restore.isPending ? "Restoring…" : "Restore"}
      </button>
      {restore.error ? (
        <p role="alert" className="w-full text-xs text-destructive">
          {actionErrorMessage(restore.error, { permission_denied: "Only owners restore apps." })}
        </p>
      ) : null}
    </div>
  );
}
