"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

/**
 * Owners and admins turn monitoring on, or pause it (devices keep what they hold and send nothing). Turning it off,
 * which makes devices delete their queue, belongs to the Settings screen. Others see who to ask.
 */
export function MonitoringSwitch({ orgId, appId, monitoring, canEdit }: { orgId: string; appId: string; monitoring: string; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (state: "on" | "paused") => api.monitoring.setMonitoring({ organizationId: orgId, appId, monitoring: state }),
    onSuccess: (data) => client.setQueryData(orgKeys.monitoringSetup(orgId, appId), data),
  });
  const on = monitoring === "on";
  if (!canEdit) {
    return <p className="text-sm text-muted-foreground">{on ? "Monitoring is on." : "Ask an owner or admin to turn monitoring on."}</p>;
  }
  return (
    <div className="space-y-2">
      <button type="button" disabled={set.isPending} onClick={() => set.mutate(on ? "paused" : "on")} className={on ? buttonClass.secondary : buttonClass.primary}>
        {set.isPending ? "Saving…" : on ? "Pause monitoring" : "Turn monitoring on"}
      </button>
      {set.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners and admins turn monitoring on or off." })}
        </p>
      ) : null}
    </div>
  );
}
