"use client";

import type { MonitoringSetup } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

const onlyManagers = { permission_denied: "Only owners and admins change screenshots." };

/**
 * Whether devices may send the masked screen with each error, and the purge of what is stored. The app must also
 * allow it in its build, have the user's consent and call `startCapture()`. Owners and admins change it; others see
 * the state.
 */
export function ScreenshotSettings({ orgId, appId, setup, canEdit }: { orgId: string; appId: string; setup: MonitoringSetup; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (enabled: boolean) => api.monitoring.setScreenshotCapture({ organizationId: orgId, appId, enabled }),
    onSuccess: (data) => client.setQueryData(orgKeys.monitoringSetup(orgId, appId), data),
  });
  const purge = useMutation({ mutationFn: () => api.monitoring.purgeScreenshots({ organizationId: orgId, appId }) });
  const on = setup.captureScreenshot;

  return (
    <div className="space-y-4 text-sm">
      <p>
        <span className="font-medium">{on ? "Screenshots are on." : "Screenshots are off."}</span>{" "}
        <span className="text-muted-foreground">
          {on
            ? "Devices that allow it in their build, have the user's consent and called startCapture() send the masked screen with each error."
            : "Turn them on to see the screen at each error, with text, inputs and images masked on the device."}
        </span>
      </p>
      {canEdit ? (
        <div className="flex flex-wrap items-start gap-3">
          <button type="button" disabled={set.isPending} onClick={() => set.mutate(!on)} className={on ? buttonClass.secondary : buttonClass.primary}>
            {set.isPending ? "Saving…" : on ? "Turn screenshots off" : "Turn screenshots on"}
          </button>
          <ConfirmButton label="Delete stored screenshots" confirmLabel="Delete every screenshot of this app" onConfirm={() => purge.mutate()} pending={purge.isPending} />
        </div>
      ) : (
        <p className="text-muted-foreground">Ask an owner or admin to change screenshots.</p>
      )}
      {set.isError ? (
        <p role="alert" className="text-destructive">
          {actionErrorMessage(set.error, onlyManagers)}
        </p>
      ) : null}
      {purge.isError ? (
        <p role="alert" className="text-destructive">
          {actionErrorMessage(purge.error, onlyManagers)}
        </p>
      ) : null}
      {purge.isSuccess ? (
        <p role="status" className="text-muted-foreground">
          {Number(purge.data.purged) === 0 ? "There were no screenshots to delete." : `${Number(purge.data.purged).toLocaleString("en-US")} screenshots will be deleted within a minute.`}
        </p>
      ) : null}
    </div>
  );
}
