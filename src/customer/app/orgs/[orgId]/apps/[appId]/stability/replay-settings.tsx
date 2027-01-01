"use client";

import type { MonitoringSetup } from "@patchpilot/api/customer";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

const presets = [0, 0.01, 0.05, 0.1, 0.25, 1];

/** A replay sample rate in words: "Off" or a share of sessions. */
export function replayRateLabel(rate: number): string {
  return rate <= 0 ? "Off" : `${Math.round(rate * 1000) / 10}% of sessions`;
}

/**
 * The share of sessions devices record for replay (ADR-0056): off by default, and only with frames before errors on,
 * because a recorded session uploads its masked frames every 30 seconds. Owners and admins change it; others see it.
 */
export function ReplaySettings({ orgId, appId, setup, canEdit }: { orgId: string; appId: string; setup: MonitoringSetup; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (rate: number) => api.monitoring.setReplaySampleRate({ organizationId: orgId, appId, rate }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.monitoringSetup(orgId, appId) }),
  });
  const rate = set.isPending ? set.variables : setup.replaySampleRate;
  const options = [...new Set([...presets, rate])].sort((a, b) => a - b).map((r) => ({ value: String(r), label: replayRateLabel(r) }));
  return (
    <div className="space-y-2 text-sm">
      {canEdit ? (
        <MenuSelect label="Session replay" labelStyle="inline" value={String(rate)} disabled={set.isPending} onValueChange={(v) => set.mutate(Number(v))} options={options} triggerClassName="min-w-44" />
      ) : (
        <p>
          <span className="text-muted-foreground">Session replay: </span>
          {replayRateLabel(rate)}
        </p>
      )}
      <p className="max-w-prose text-muted-foreground">
        A recorded session sends the same masked frames as the seconds before an error, one a second at most, for up to 30 minutes in the
        foreground. It needs frames before errors on and the app&apos;s <code>startCapture()</code>. Replays are kept 14 days and count against the
        plan&apos;s replay storage.
      </p>
      {!setup.captureVideo && rate > 0 ? <p className="text-warning">Frames before errors are off, so no session is recorded.</p> : null}
      {set.isError ? (
        <p role="alert" className="text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners and admins change session replay." })}
        </p>
      ) : null}
    </div>
  );
}
