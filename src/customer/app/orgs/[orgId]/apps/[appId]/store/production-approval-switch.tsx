"use client";

import type { StoreConnection } from "@patchpilot/api/customer";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

/**
 * Owners choose whether production store actions need a second member's approval (on by default, audited by the
 * API). Unlike channels, turning it off changes nothing already waiting, so there's no confirm step. Same look as
 * the channel ApprovalSwitch.
 */
export function ProductionApprovalSwitch({ orgId, appId, connection, canEdit }: { orgId: string; appId: string; connection: StoreConnection; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (required: boolean) => api.store.setStoreProductionApproval({ organizationId: orgId, appId, platform: connection.platform, required }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.storeConnections(orgId, appId) }),
  });
  const on = connection.productionApproval;
  const label = `Production approval ${on ? "required" : "off"}`;
  if (!canEdit) return <p className="text-xs text-muted-foreground">{label}</p>;
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Require approval for production store actions"
        disabled={set.isPending}
        onClick={() => set.mutate(!on)}
        className="inline-flex min-h-8 items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <span aria-hidden className={`relative inline-block h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-muted-foreground/30"}`}>
          <span className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow-sm transition-transform ${on ? "translate-x-3" : "translate-x-0"}`} />
        </span>
        {label}
      </button>
      {set.isError ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners change production approval." })}
        </p>
      ) : null}
    </div>
  );
}
