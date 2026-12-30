"use client";

import type { App } from "@patchpilot/api/customer";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { orgKeys } from "../../queries";

/**
 * Whether device event batches record the country they came from (on by default). Owners and admins switch it (audited
 * by the API); everyone else sees the current setting.
 */
export function CountrySetting({ orgId, app, canEdit }: { orgId: string; app: App; canEdit: boolean }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (on: boolean) => api.apps.setAppCountry({ organizationId: orgId, appId: app.id, recordCountry: on }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.app(orgId, app.id) }),
  });
  const on = app.recordCountry;
  if (!canEdit) return <p className="text-sm">Recording country is {on ? "on" : "off"}.</p>;
  return (
    <div className="space-y-2">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={set.isPending}
        onClick={() => set.mutate(!on)}
        className="inline-flex min-h-8 items-center gap-2 text-sm"
      >
        <span aria-hidden className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-muted-foreground/30"}`}>
          <span className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${on ? "translate-x-4" : "translate-x-0"}`} />
        </span>
        Record country
      </button>
      {set.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners and admins change this." })}
        </p>
      ) : null}
    </div>
  );
}
