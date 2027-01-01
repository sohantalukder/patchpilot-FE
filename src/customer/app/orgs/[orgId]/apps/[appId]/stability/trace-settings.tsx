"use client";

import type { MonitoringSetup } from "@patchpilot/api/customer";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

const presets = [0, 0.01, 0.1, 0.25, 0.5, 1];

/** A sample rate in words: "Off" or a percentage. */
export function rateLabel(rate: number): string {
  return rate <= 0 ? "Off" : `${Math.round(rate * 1000) / 10}% of traces`;
}

/**
 * The share of traces devices send (ADR-0045): off by default, because spans add records against the daily cap.
 * Owners and admins change it; others see it.
 */
export function TraceSettings({ orgId, appId, setup, canEdit }: { orgId: string; appId: string; setup: MonitoringSetup; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (rate: number) => api.monitoring.setTraceSampleRate({ organizationId: orgId, appId, rate }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.monitoringSetup(orgId, appId) }),
  });
  const rate = set.isPending ? set.variables : setup.traceSampleRate;
  const options = [...new Set([...presets, rate])].sort((a, b) => a - b).map((r) => ({ value: String(r), label: rateLabel(r) }));
  return (
    <div className="space-y-2 text-sm">
      {canEdit ? (
        <MenuSelect label="Trace sample rate" labelStyle="inline" value={String(rate)} disabled={set.isPending} onValueChange={(v) => set.mutate(Number(v))} options={options} triggerClassName="min-w-40" />
      ) : (
        <p>
          <span className="text-muted-foreground">Trace sample rate: </span>
          {rateLabel(rate)}
        </p>
      )}
      <p className="max-w-prose text-muted-foreground">
        Each screen starts a trace; a sampled one sends its screen load, taps and HTTP calls. Spans may use up to 40% of the app&apos;s daily record cap. The app needs the SDK&apos;s tracing calls.
      </p>
      {set.isError ? (
        <p role="alert" className="text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners and admins change tracing." })}
        </p>
      ) : null}
    </div>
  );
}
