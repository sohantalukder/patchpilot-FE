"use client";

import { isInvalidArgument } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type FormEvent } from "react";

import { api } from "./api";
import { buttonClass } from "./buttons";
import { organizationNameError } from "./organization-name";
import { organizationsKey } from "./organization-list-query";
import { useEndSessionOnUnauthenticated } from "./session";

/** Creates an organization with the caller as owner, then refreshes the list. */
export function CreateOrganizationForm() {
  const id = useId();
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
      if (isInvalidArgument(error)) {
        setFieldError("The API rejected this name. Use 1 to 100 characters, without control characters.");
        input.current?.focus();
      }
    },
  });
  useEndSessionOnUnauthenticated(create.error);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = organizationNameError(name);
    setFieldError(problem);
    setCreated(undefined);
    if (problem) {
      input.current?.focus();
      return;
    }
    create.mutate(name.trim());
  }

  const failed = create.isError && !isInvalidArgument(create.error);
  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-heading`} className="rounded-lg border border-border bg-card p-6">
      <h2 id={`${id}-heading`} className="font-heading text-lg font-semibold">
        Create an organization
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">You&apos;ll be its owner and can invite teammates.</p>
      <label htmlFor={`${id}-name`} className="mt-4 block text-sm font-medium">
        Organization name
      </label>
      <input
        ref={input}
        id={`${id}-name`}
        name="name"
        value={name}
        autoComplete="organization"
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name && setFieldError(organizationNameError(name))}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={fieldError ? `${id}-error` : `${id}-hint`}
        className="mt-2 block min-h-11 w-full max-w-md rounded-md border border-border bg-background px-3 text-base aria-invalid:border-destructive"
      />
      {fieldError ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-destructive">
          {fieldError}
        </p>
      ) : (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
          Up to 100 characters. You can rename it later.
        </p>
      )}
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
          We couldn&apos;t create the organization. Try again.
        </p>
      ) : null}
    </form>
  );
}
