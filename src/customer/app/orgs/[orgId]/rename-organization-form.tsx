"use client";

import type { Organization } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { organizationsKey } from "../../organization-list-query";
import { nameError } from "../../name-rule";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

/** Organization settings: the display name. */
export function RenameOrganizationForm({ org }: { org: Organization }) {
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [name, setName] = useState(org.name);
  const [fieldError, setFieldError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const rename = useMutation({
    mutationFn: (value: string) => api.organizations.renameOrganization({ organizationId: org.id, name: value }),
    onSuccess: (res) => {
      setSaved(true);
      if (res.organization) setName(res.organization.name);
      void client.invalidateQueries({ queryKey: orgKeys.organization(org.id) });
      void client.invalidateQueries({ queryKey: organizationsKey });
    },
    onError: (error) => {
      if (rpcCode(error) === "invalid_argument") {
        setFieldError("The API rejected this name. Use 1 to 100 characters, without control characters.");
        input.current?.focus();
      }
    },
  });
  useEndSessionOnUnauthenticated(rename.error);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameError(name, "organization");
    setFieldError(problem);
    setSaved(false);
    if (problem) {
      input.current?.focus();
      return;
    }
    rename.mutate(name.trim());
  }

  const unchanged = name.trim() === org.name;
  return (
    <form onSubmit={submit} noValidate aria-labelledby="settings-heading" className="rounded-lg border border-border bg-card p-6">
      <h2 id="settings-heading" className="font-heading text-lg font-semibold">
        Settings
      </h2>
      <TextField
        ref={input}
        className="mt-4"
        label="Organization name"
        name="name"
        autoComplete="organization"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setSaved(false);
        }}
        onBlur={() => setFieldError(nameError(name, "organization"))}
        error={fieldError}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={rename.isPending || unchanged} className={buttonClass.primary}>
          {rename.isPending ? "Saving…" : "Save name"}
        </button>
        <p role="status" className="text-sm text-success">
          {saved ? "Saved." : ""}
        </p>
      </div>
      {rename.isError && rpcCode(rename.error) !== "invalid_argument" ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(rename.error)}
        </p>
      ) : null}
    </form>
  );
}
