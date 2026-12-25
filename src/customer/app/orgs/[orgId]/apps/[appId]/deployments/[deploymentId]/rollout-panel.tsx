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
import { CliCommand } from "../../cli-command";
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
    <div className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <form
        className="grid gap-4 sm:grid-cols-[minmax(0,28rem)_auto] sm:items-start"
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
        <button type="submit" disabled={prepare.isPending} className={`sm:mt-[1.375rem] ${buttonClass.primary}`}>
          {prepare.isPending ? "Preparing…" : "Prepare step"}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {d.state === DeploymentState.ACTIVE ? (
          <button type="button" onClick={() => run.mutate(true)} disabled={run.isPending} className={buttonClass.secondary}>
            Pause
          </button>
        ) : null}
        {d.state === DeploymentState.PAUSED && !d.hold ? (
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
        <div className="mt-5 rounded-lg border border-warning/30 bg-warning-soft p-4">
          <p className="text-sm font-medium">
            Generation {String(pending.generation)} ({pending.action === "withdraw" ? "withdrawal" : `rollout to ${percentLabel(pending.basisPoints)}`}) is waiting for
            your deployment key.
          </p>
          <div className="mt-3">
            <CliCommand command={`patchpilot deploy sign ${d.id} --key <deployment key>`} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
