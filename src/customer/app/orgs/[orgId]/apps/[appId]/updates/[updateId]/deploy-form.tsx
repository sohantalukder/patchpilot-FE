"use client";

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
    <section aria-labelledby="deploy-heading" className="rounded-lg border border-border bg-card p-6">
      <h2 id="deploy-heading" className="font-heading text-lg font-semibold">
        Deploy
      </h2>
      <form
        className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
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
        <div>
          <label htmlFor="deploy-channel" className="block text-sm font-medium">
            Channel
          </label>
          <select
            id="deploy-channel"
            value={chosen}
            onChange={(e) => setChannel(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {channels.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
                {c.protected ? " (protected)" : ""}
              </option>
            ))}
          </select>
        </div>
        <TextField
          label="Largest rollout (%)"
          inputMode="decimal"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          error={error}
          hint="Steps up to this need no new approval."
        />
        <button type="submit" disabled={create.isPending || !chosen} className={buttonClass.primary}>
          {create.isPending ? "Requesting…" : "Request deployment"}
        </button>
      </form>
      {isProtected ? (
        <p className="mt-3 text-sm leading-6 text-muted-foreground">This channel is protected: another member must approve before the first step.</p>
      ) : null}
      {create.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(create.error, {
            invalid_argument: "That deployment isn't allowed: check the rollout, and that this update reads the data the current one may have written.",
            permission_denied: "Your role can't request deployments.",
          })}
        </p>
      ) : null}
    </section>
  );
}
