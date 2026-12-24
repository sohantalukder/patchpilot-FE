"use client";

import { DeploymentState, type Deployment, type DeploymentStep } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { orgKeys } from "../../../../queries";
import { parsePercent, percentLabel } from "../../deployment-rules";

type Props = { orgId: string; appId: string; deployment: Deployment; pending?: DeploymentStep };

/** Prepares the next rollout step or a withdrawal, and pauses or resumes. Signing happens in the CLI. */
export function RolloutPanel({ orgId, appId, deployment: d, pending }: Props) {
  const client = useQueryClient();
  const [percent, setPercent] = useState("");
  const [error, setError] = useState<string>();
  const ids = { organizationId: orgId, appId, deploymentId: d.id };
  const refresh = () => {
    void client.invalidateQueries({ queryKey: orgKeys.deployment(orgId, appId, d.id) });
    void client.invalidateQueries({ queryKey: orgKeys.deployments(orgId, appId) });
  };
  const prepare = useMutation({
    mutationFn: (step: { withdraw: boolean; basisPoints: number }) => api.deployments.prepareStep({ ...ids, ...step }),
    onSuccess: refresh,
  });
  const run = useMutation({
    mutationFn: async (pause: boolean) => {
      if (pause) await api.deployments.pauseDeployment(ids);
      else await api.deployments.resumeDeployment(ids);
    },
    onSuccess: refresh,
  });
  const live = d.state === DeploymentState.ACTIVE || d.state === DeploymentState.PAUSED;

  return (
    <section aria-labelledby="rollout-heading" className="rounded-lg border border-border bg-card p-6">
      <h2 id="rollout-heading" className="font-heading text-lg font-semibold">
        Rollout
      </h2>
      <form
        className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = parsePercent(percent);
          if ("error" in parsed) {
            setError(parsed.error);
            return;
          }
          if (parsed.bp > d.maxBasisPoints) {
            setError(`The approval covers at most ${percentLabel(d.maxBasisPoints)}.`);
            return;
          }
          setError(undefined);
          prepare.mutate({ withdraw: false, basisPoints: parsed.bp });
        }}
      >
        <TextField
          label="Next rollout (%)"
          inputMode="decimal"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          error={error}
          hint={`Up to ${percentLabel(d.maxBasisPoints)}. Installations already in the rollout stay in it.`}
        />
        <button type="submit" disabled={prepare.isPending} className={buttonClass.primary}>
          {prepare.isPending ? "Preparing…" : "Prepare step"}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {d.state === DeploymentState.ACTIVE ? (
          <button type="button" onClick={() => run.mutate(true)} disabled={run.isPending} className={buttonClass.secondary}>
            Pause
          </button>
        ) : null}
        {d.state === DeploymentState.PAUSED ? (
          <button type="button" onClick={() => run.mutate(false)} disabled={run.isPending} className={buttonClass.secondary}>
            Resume
          </button>
        ) : null}
        {live ? (
          <ConfirmButton
            label="Withdraw"
            confirmLabel="Prepare a withdrawal"
            onConfirm={() => prepare.mutate({ withdraw: true, basisPoints: 10000 })}
            pending={prepare.isPending}
          />
        ) : null}
      </div>
      {prepare.isError || run.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(prepare.error ?? run.error, {
            permission_denied: "Your role can't change this deployment.",
            invalid_argument: "That step isn't allowed. A resumed deployment needs an unexpired signed step and root.",
            aborted: "The deployment changed meanwhile. Reload the page.",
          })}
        </p>
      ) : null}
      {pending ? (
        <div className="mt-4 rounded-md border border-border bg-background p-4">
          <p className="text-sm font-medium">
            Generation {String(pending.generation)} ({pending.action === "withdraw" ? "withdrawal" : `rollout to ${percentLabel(pending.basisPoints)}`}) is waiting for
            your deployment key.
          </p>
          <pre className="mt-2 overflow-x-auto font-mono text-sm">{`patchpilot deploy sign ${d.id} --key <deployment key>`}</pre>
        </div>
      ) : null}
    </section>
  );
}
