"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";

import { actionErrorMessage } from "./action-error";
import { api } from "./api";
import { nameError } from "./name-rule";
import { organizationsKey } from "./organization-list-query";
import { useEndSessionOnUnauthenticated } from "./session";

const rejected = "The API rejected this name. Use 1 to 100 characters, without control characters.";

/** Creates an organization with the caller as owner, then refreshes the list. */
export function CreateOrganizationForm() {
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const create = useMutation({
    mutationFn: (value: string) => api.organizations.createOrganization({ name: value }),
    onSuccess: (res) => {
      setName("");
      setCreated(res.organization?.name);
      void client.invalidateQueries({ queryKey: organizationsKey });
    },
    onError: (error) => {
      if (rpcCode(error) === "invalid_argument") {
        setFieldError(rejected);
        input.current?.focus();
      }
    },
  });
  useEndSessionOnUnauthenticated(create.error);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameError(name, "organization");
    setFieldError(problem);
    setCreated(undefined);
    if (problem) {
      input.current?.focus();
      return;
    }
    create.mutate(name.trim());
  }

  const failed = create.isError && rpcCode(create.error) !== "invalid_argument";
  return (
    <form onSubmit={submit} noValidate aria-labelledby="create-org-heading" className="rounded-lg border border-border bg-card p-6">
      <h2 id="create-org-heading" className="font-heading text-lg font-semibold">
        Create an organization
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">You&apos;ll be its owner and can invite teammates.</p>
      <TextField
        ref={input}
        className="mt-4"
        label="Organization name"
        name="name"
        autoComplete="organization"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name && setFieldError(nameError(name, "organization"))}
        hint="Up to 100 characters. You can rename it later."
        error={fieldError}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={create.isPending} className={buttonClass.primary}>
          {create.isPending ? "Creating…" : "Create organization"}
        </button>
        <p role="status" className="text-sm text-success">
          {created ? `Created ${created}.` : ""}
        </p>
      </div>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(create.error, { other: "We couldn't create the organization. Try again." })}
        </p>
      ) : null}
    </form>
  );
}
