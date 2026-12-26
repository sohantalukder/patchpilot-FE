"use client";

import type { StoreConnection } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { panelClass } from "@patchpilot/ui/page";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { formatRelative } from "../../../../../dates";
import { platformLabel } from "../../../app-rules";
import { orgKeys } from "../../../queries";
import { ConnectForm } from "./connect-form";
import { ProductionApprovalSwitch } from "./production-approval-switch";
import { connectionStatus, storeName } from "./store-rules";

type Props = {
  orgId: string;
  appId: string;
  connection: StoreConnection;
  keysEnabled: boolean;
  can: { connect: boolean; manage: boolean; setApproval: boolean };
};

/** One platform's store link: its saved key (hint only), status, sync and the production approval rule. */
export function ConnectionCard({ orgId, appId, connection: c, keysEnabled, can }: Props) {
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const refresh = () => void client.invalidateQueries({ queryKey: orgKeys.storeConnections(orgId, appId) });
  const remove = useMutation({ mutationFn: () => api.store.disconnectStore({ organizationId: orgId, appId, platform: c.platform }), onSuccess: refresh });
  const sync = useMutation({
    mutationFn: () => api.store.syncStore({ organizationId: orgId, appId, platform: c.platform }),
    onSuccess: () => {
      refresh();
      void client.invalidateQueries({ queryKey: orgKeys.storeReleases(orgId, appId) });
    },
  });
  const saved = c.status !== "none";
  const status = connectionStatus(c.status);
  const checked = formatRelative(c.lastCheckTime);
  const synced = formatRelative(c.lastSyncTime);
  const set = formatRelative(c.credentialSetTime);
  const error = remove.error ?? sync.error;

  return (
    <article aria-label={`${storeName(c.platform)} connection`} className={`${panelClass} flex flex-col gap-4 p-5`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{storeName(c.platform)}</h3>
          <p className="text-xs text-muted-foreground">{platformLabel(c.platform)}</p>
        </div>
        <Badge variant={status.tone}>{status.label}</Badge>
      </header>

      {saved ? (
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">Key</dt>
          <dd className="min-w-0 font-mono text-[13px] [overflow-wrap:anywhere]">{c.credentialHint}</dd>
          {set ? (
            <>
              <dt className="text-muted-foreground">Saved</dt>
              <dd>
                <time dateTime={set.iso} title={set.full}>
                  {set.text}
                </time>
              </dd>
            </>
          ) : null}
          <dt className="text-muted-foreground">Last check</dt>
          <dd>
            {checked ? (
              <time dateTime={checked.iso} title={checked.full}>
                {checked.text}
              </time>
            ) : (
              "Not yet"
            )}
          </dd>
          <dt className="text-muted-foreground">Last sync</dt>
          <dd>
            {synced ? (
              <time dateTime={synced.iso} title={synced.full}>
                {synced.text}
              </time>
            ) : (
              "Not yet"
            )}
          </dd>
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">
          {keysEnabled
            ? "CLI only. The CLI uploads and releases with your own key. Save a key here so PatchPilot can show live store status and run rollout actions from this page."
            : "Saving keys is off on this server. The CLI works with a key on your machine or CI; see the commands below."}
        </p>
      )}

      {c.status === "failing" && c.lastError ? (
        <p role="status" className="rounded-lg border border-destructive/30 bg-danger-soft px-3 py-2 text-sm text-destructive">
          {c.lastError}
        </p>
      ) : null}

      {editing ? (
        <ConnectForm orgId={orgId} appId={appId} platform={c.platform} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {saved && can.manage ? (
            <button type="button" className={buttonClass.secondary} disabled={sync.isPending} onClick={() => sync.mutate()}>
              <RefreshCw aria-hidden className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} />
              {sync.isPending ? "Syncing…" : "Sync now"}
            </button>
          ) : null}
          {can.connect && keysEnabled ? (
            <button type="button" className={saved ? buttonClass.secondary : buttonClass.primary} onClick={() => setEditing(true)}>
              {saved ? "Replace key" : "Connect"}
            </button>
          ) : null}
          {saved && can.connect ? (
            <ConfirmButton label="Remove key" confirmLabel={`Remove the ${storeName(c.platform)} key`} onConfirm={() => remove.mutate()} pending={remove.isPending} />
          ) : null}
        </div>
      )}
      {sync.isSuccess ? (
        <p role="status" className="text-sm text-muted-foreground">
          Sync queued. Releases update here when it finishes.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(error)}
        </p>
      ) : null}

      <footer className="mt-auto border-t pt-3">
        <ProductionApprovalSwitch orgId={orgId} appId={appId} connection={c} canEdit={can.setApproval} />
        {!saved && c.productionApproval ? (
          <p className="mt-1 text-xs text-muted-foreground">Without a saved key, approval is a rule the CLI follows. Anyone holding the key can still act in the store&apos;s own console.</p>
        ) : null}
      </footer>
    </article>
  );
}
