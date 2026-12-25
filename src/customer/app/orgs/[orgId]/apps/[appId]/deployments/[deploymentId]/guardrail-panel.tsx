"use client";

import type { Deployment } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { orgKeys } from "../../../../queries";
import { parsePercent, percentLabel } from "../../deployment-rules";
import { parseMinStarts } from "./guardrail-rules";

/**
 * Sets the guardrail that pauses this deployment when too many installations roll its update back (ADR-0017 §8).
 * The worker pauses; nothing is ever rolled back for you.
 */
export function GuardrailPanel({ orgId, appId, deployment: d }: { orgId: string; appId: string; deployment: Deployment }) {
  const client = useQueryClient();
  const g = d.guardrail;
  const on = (g?.maxRollbackBasisPoints ?? 0) > 0;
  const [rate, setRate] = useState(on ? String(g!.maxRollbackBasisPoints / 100) : "");
  const [min, setMin] = useState(String(g?.minStarts || 500));
  const [errors, setErrors] = useState<{ rate?: string; min?: string }>({});
  const save = useMutation({
    mutationFn: (guardrail: { maxRollbackBasisPoints: number; minStarts: number }) =>
      api.deployments.setDeploymentGuardrail({ organizationId: orgId, appId, deploymentId: d.id, guardrail }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.deployment(orgId, appId, d.id) }),
  });

  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <p className="mb-4 text-sm">
        {on ? (
          <>
            On: pauses after <strong>{g!.minStarts.toLocaleString("en-US")}</strong> started installations if more than{" "}
            <strong>{percentLabel(g!.maxRollbackBasisPoints)}</strong> rolled back.
          </>
        ) : (
          "Off. Without a guardrail, a bad rollback rate doesn't pause anything."
        )}
      </p>
      <form
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          const r = parsePercent(rate);
          const m = parseMinStarts(min);
          setErrors({ rate: "error" in r ? r.error : undefined, min: "error" in m ? m.error : undefined });
          if ("error" in r || "error" in m) return;
          save.mutate({ maxRollbackBasisPoints: r.bp, minStarts: m.value });
        }}
      >
        <TextField label="Pause above (% rolled back)" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} error={errors.rate} hint="Share of started installations." />
        <TextField label="After (started installations)" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} error={errors.min} hint="At least 100. Fewer starts are not enough data." />
        <button type="submit" disabled={save.isPending} className={`lg:mt-[1.375rem] ${buttonClass.primary}`}>
          {save.isPending ? "Saving…" : on ? "Update guardrail" : "Turn on"}
        </button>
      </form>
      {on ? (
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate({ maxRollbackBasisPoints: 0, minStarts: g!.minStarts })}
          className={`mt-4 ${buttonClass.secondary}`}
        >
          Turn off
        </button>
      ) : null}
      {save.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(save.error, {
            permission_denied: "Your role can't change this deployment's guardrail.",
            invalid_argument: "Use a rate up to 100% and at least 100 started installations.",
          })}
        </p>
      ) : null}
    </div>
  );
}
