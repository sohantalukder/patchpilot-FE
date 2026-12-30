"use client";

import type { Organization } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "./action-error";
import { api } from "./api";
import { nameError } from "./name-rule";
import { OrganizationDialog } from "./organization-dialog";
import { organizationsKey } from "./organization-list-query";

/** The rename dialog, opened by its caller. Offer it to owners and admins; the API enforces that too. */
export function RenameOrganizationDialog({
  org,
  open,
  onOpenChange: setOpen,
}: {
  org: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const client = useQueryClient();
  const [name, setName] = useState(org.name);
  const [fieldError, setFieldError] = useState<string>();
  const rename = useMutation({
    mutationFn: (value: string) =>
      api.organizations.renameOrganization({
        organizationId: org.id,
        name: value,
      }),
    onSuccess: () => {
      setOpen(false);
      void client.invalidateQueries({ queryKey: organizationsKey });
      void client.invalidateQueries({ queryKey: ["org", org.id] });
    },
  });
  return (
    <OrganizationDialog
      open={open}
      onOpenChange={(o) => {
        if (rename.isPending) return;
        setOpen(o);
        setName(org.name);
        setFieldError(undefined);
        rename.reset();
      }}
      title={`Rename ${org.name}`}
      description="The new name shows to everyone in the organization and on invitations."
    >
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const problem = nameError(name, "organization");
          setFieldError(problem);
          if (!problem) rename.mutate(name.trim());
        }}
      >
        <TextField
          label="Organization name"
          name="name"
          autoComplete="organization"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError}
        />
        {rename.error ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(rename.error, {
              permission_denied:
                "Only owners and admins rename the organization.",
            })}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={buttonClass.secondary}
            disabled={rename.isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={buttonClass.primary}
            disabled={rename.isPending || name.trim() === org.name}
          >
            {rename.isPending ? "Saving…" : "Save name"}
          </button>
        </div>
      </form>
    </OrganizationDialog>
  );
}
