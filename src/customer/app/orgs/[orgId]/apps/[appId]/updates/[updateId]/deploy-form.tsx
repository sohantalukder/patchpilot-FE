"use client";

import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { getApp, orgKeys } from "../../../../queries";
import { parsePercent } from "../../deployment-rules";

/** Requests a deployment of a signed update to one of the app's channels. */
export function DeployForm({ orgId, appId, updateId }: { orgId: string; appId: string; updateId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const client = useQueryClient();
  const router = useRouter();
  const [channel, setChannel] = useState("");
  const [percent, setPercent] = useState("10");
  const [error, setError] = useState<string>();
  const channels = app.data?.channels ?? [];
  const chosen = channel || channels[0]?.name || "";
  const isProtected = channels.find((c) => c.name === chosen)?.protected ?? false;

  const create = useMutation({
    mutationFn: (maxBasisPoints: number) =>
      api.deployments.createDeployment({ organizationId: orgId, appId, updateId, channel: chosen, maxBasisPoints }),
    onSuccess: (res) => {
      void client.invalidateQueries({ queryKey: orgKeys.deployments(orgId, appId) });
      if (res.deployment) router.push(`/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}/deployments/${encodeURIComponent(res.deployment.id)}`);
    },
  });

  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <form
        className="grid gap-4 sm:grid-cols-2 sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = parsePercent(percent);
          if ("error" in parsed) {
            setError(parsed.error);
            return;
          }
          setError(undefined);
          create.mutate(parsed.bp);
        }}
      >
        <SelectField
          label="Channel"
          value={chosen}
          onValueChange={setChannel}
          triggerClassName="font-mono text-[13px]"
          options={channels.map((c) => ({ value: c.name, label: c.protected ? `${c.name} (protected)` : c.name }))}
        />
        <TextField
          label="Largest rollout (%)"
          inputMode="decimal"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          error={error}
          hint="Steps up to this need no new approval."
        />
        <button type="submit" disabled={create.isPending || !chosen} className={`justify-self-start sm:col-span-2 ${buttonClass.primary}`}>
          {create.isPending ? "Requesting…" : "Request deployment"}
        </button>
      </form>
      {isProtected ? (
        <p className="mt-3 text-sm leading-6 text-warning">This channel is protected: another member must approve before the first step.</p>
      ) : null}
      {create.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(create.error, {
            invalid_argument: "That deployment isn't allowed: check the rollout, and that this update reads the data the current one may have written.",
            permission_denied: "Your role can't request deployments.",
            aborted: "This month's activations passed your plan's limit and the 7-day grace ended. New updates wait for next month or a bigger plan; rolling back to an update that was live on this channel still works.",
          })}
        </p>
      ) : null}
    </div>
  );
}
