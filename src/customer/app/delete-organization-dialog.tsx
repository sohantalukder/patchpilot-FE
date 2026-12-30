"use client";

import type { Organization } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "./action-error";
import { api } from "./api";
import { OrganizationDialog } from "./organization-dialog";
import { organizationsKey } from "./organization-list-query";

/**
 * The delete dialog (ADR-0038), opened by its caller: typing the organization's name schedules its purge 30 days ahead
 * and locks it at once; an owner can restore it from the organization list until then. The API refuses while a
 * subscription is live. Show it to owners only; the API enforces that too.
 */
export function DeleteOrganizationDialog({
  org,
  open,
  onOpenChange: setOpen,
  onDeleted,
}: {
  org: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const client = useQueryClient();
  const [typed, setTyped] = useState("");
  const del = useMutation({
    mutationFn: () =>
      api.organizations.deleteOrganization({
        organizationId: org.id,
        confirmName: typed,
      }),
    onSuccess: () => {
      setOpen(false);
      void client.invalidateQueries({ queryKey: organizationsKey });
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
      title={`Delete ${org.name}?`}
      description="The organization is locked now and deleted for good in 30 days, with its apps, updates, deployments, members, API tokens, billing records and activity. Until then an owner can restore it from the organization list. Cancel any subscription in Billing first."
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed === org.name) del.mutate();
        }}
      >
        <TextField
          label={`Type ${org.name} to confirm`}
          name="confirm"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        {del.error ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(del.error, {
              permission_denied: "Only owners delete the organization.",
            })}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={buttonClass.secondary}
            disabled={del.isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={buttonClass.danger}
            disabled={del.isPending || typed !== org.name}
          >
            {del.isPending ? "Deleting…" : "Delete organization"}
          </button>
        </div>
      </form>
    </OrganizationDialog>
  );
}
