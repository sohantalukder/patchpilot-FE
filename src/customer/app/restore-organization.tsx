"use client";

import type { Organization } from "@patchpilot/api/customer";
import { buttonVariants } from "@patchpilot/ui/components/button";
import { Badge } from "@patchpilot/ui/components/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "./action-error";
import { api } from "./api";
import { formatTimestamp } from "./dates";
import { organizationsKey } from "./organization-list-query";

/**
 * For an organization waiting to be deleted (owners only see these): a chip with the purge date and a small Restore
 * button on one line, so the card or row keeps its height.
 */
export function RestoreOrganization({ org }: { org: Organization }) {
  const client = useQueryClient();
  const restore = useMutation({
    mutationFn: () => api.organizations.restoreOrganization({ organizationId: org.id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: organizationsKey }),
  });
  const when = formatTimestamp(org.deleteTime);
  return (
    <div className="relative z-10 flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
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
          aria-label={`Restore ${org.name}`}
          disabled={restore.isPending}
          onClick={() => restore.mutate()}
        >
          {restore.isPending ? "Restoring…" : "Restore"}
        </button>
      </div>
      {restore.error ? (
        <p role="alert" className="text-xs text-destructive">
          {actionErrorMessage(restore.error, { permission_denied: "Only owners restore the organization." })}
        </p>
      ) : null}
    </div>
  );
}
