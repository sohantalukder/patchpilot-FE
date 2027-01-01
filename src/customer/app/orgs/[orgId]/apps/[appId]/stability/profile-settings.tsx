"use client";

import type { MonitoringSetup } from "@patchpilot/api/customer";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

const presets = [0, 0.1, 0.25, 0.5, 1];

/** A profile sample rate in words: "Off" or a share of sampled screens. */
export function profileRateLabel(rate: number): string {
  return rate <= 0 ? "Off" : `${Math.round(rate * 1000) / 10}% of sampled screens`;
}

/**
 * The share of sampled traces Android devices profile (ADR-0058): off by default, and only within the trace rate.
 * Owners and admins change it; others see it.
 */
export function ProfileSettings({ orgId, appId, setup, canEdit }: { orgId: string; appId: string; setup: MonitoringSetup; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (rate: number) => api.monitoring.setProfileSampleRate({ organizationId: orgId, appId, rate }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.monitoringSetup(orgId, appId) }),
  });
  const rate = set.isPending ? set.variables : setup.profileSampleRate;
  const options = [...new Set([...presets, rate])].sort((a, b) => a - b).map((r) => ({ value: String(r), label: profileRateLabel(r) }));
  return (
    <div className="space-y-2 text-sm">
      {canEdit ? (
        <MenuSelect label="Profiling" labelStyle="inline" value={String(rate)} disabled={set.isPending} onValueChange={(v) => set.mutate(Number(v))} options={options} triggerClassName="min-w-52" />
      ) : (
        <p>
          <span className="text-muted-foreground">Profiling: </span>
          {profileRateLabel(rate)}
        </p>
      )}
      <p className="max-w-prose text-muted-foreground">
        Android only. A profiled screen samples the main thread every 10 ms while it loads, at most 10 seconds, and shows where the time went on
        the Performance page. It applies within the trace sample rate, so tracing must be on too.
      </p>
      {setup.traceSampleRate <= 0 && rate > 0 ? <p className="text-warning">Tracing is off, so no screen is profiled.</p> : null}
      {set.isError ? (
        <p role="alert" className="text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners and admins change profiling." })}
        </p>
      ) : null}
    </div>
  );
}
