"use client";

import type { App } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { OrganizationDialog } from "../../organization-dialog";

/**
 * The delete dialog (ADR-0040), opened by its caller: typing the app's name schedules its purge 30 days ahead and
 * locks it at once; an owner can restore it from the app list until then. Show it to owners only; the API enforces that.
 */
export function DeleteAppDialog({
  orgId,
  app,
  open,
  onOpenChange: setOpen,
  onDeleted,
}: {
  orgId: string;
  app: App;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const client = useQueryClient();
  const [typed, setTyped] = useState("");
  const del = useMutation({
    mutationFn: () => api.apps.deleteApp({ organizationId: orgId, appId: app.id, confirmName: typed }),
    onSuccess: () => {
      setOpen(false);
      void client.invalidateQueries({ queryKey: ["org", orgId] });
      onDeleted?.();
    },
  });
  return (
    <OrganizationDialog
      open={open}
      onOpenChange={(o) => {
        if (del.isPending) return;
        setOpen(o);
        setTyped("");
        del.reset();
      }}
      title={`Delete ${app.name}?`}
      description="The app is locked now and deleted for good in 30 days, with its updates, deployments, data revisions, store releases and insights. Installed copies keep the update they run. Until then an owner can restore it from the app list."
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed === app.name) del.mutate();
        }}
      >
        <TextField label={`Type ${app.name} to confirm`} name="confirm" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {del.error ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(del.error, { permission_denied: "Only owners delete apps." })}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" className={buttonClass.secondary} disabled={del.isPending} onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="submit" className={buttonClass.danger} disabled={del.isPending || typed !== app.name}>
            {del.isPending ? "Deleting…" : "Delete app"}
          </button>
        </div>
      </form>
    </OrganizationDialog>
  );
}
