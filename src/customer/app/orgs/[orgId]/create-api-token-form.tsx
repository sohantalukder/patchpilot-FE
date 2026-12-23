"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type FormEvent } from "react";
import { buttonClass } from "@patchpilot/ui/buttons";
import { OneTimeSecret } from "@patchpilot/ui/one-time-secret";
import { TextField } from "@patchpilot/ui/text-field";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { nameError } from "../../name-rule";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

/** The only scope the API knows today; app and release scopes arrive with P3. */
const scopes = ["org:read"];
const lifetimes = [7, 30, 90, 180, 365];

type Issued = { name: string; secret: string };

/** Issues a token. The secret lives only in this component's state until Done. */
export function CreateApiTokenForm({ orgId }: { orgId: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [days, setDays] = useState(90);
  const [fieldError, setFieldError] = useState<string>();
  const [issued, setIssued] = useState<Issued>();
  const create = useMutation({
    mutationFn: (vars: { name: string; lifetimeDays: number }) => api.apiTokens.createApiToken({ organizationId: orgId, scopes, ...vars }),
    gcTime: 0,
  });
  useEndSessionOnUnauthenticated(create.error);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameError(name, "token");
    setFieldError(problem);
    if (problem) {
      input.current?.focus();
      return;
    }
    try {
      const res = await create.mutateAsync({ name: name.trim(), lifetimeDays: days });
      setIssued({ name: res.apiToken?.name ?? name.trim(), secret: res.secret });
      create.reset();
      setName("");
      void client.invalidateQueries({ queryKey: orgKeys.apiTokens(orgId) });
    } catch (error) {
      if (rpcCode(error) === "invalid_argument") {
        setFieldError("The API rejected this token. Use a name of 1 to 100 characters.");
        input.current?.focus();
      }
    }
  }

  if (issued) {
    return (
      <OneTimeSecret title={`Token “${issued.name}” created.`} label="Token" value={issued.secret} onDone={() => setIssued(undefined)}>
        Copy it now and store it in your CI secrets; it&apos;s shown only once. Send it as <code>Authorization: Bearer &lt;token&gt;</code>.
      </OneTimeSecret>
    );
  }

  const failed = create.isError && rpcCode(create.error) !== "invalid_argument";
  return (
    <form onSubmit={submit} noValidate aria-label="Create an API token" className="rounded-lg border border-border bg-card p-6">
      <div className="flex flex-wrap items-start gap-4">
        <TextField
          ref={input}
          className="min-w-64 flex-1"
          label="Token name"
          name="token-name"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name && setFieldError(nameError(name, "token"))}
          hint="Where it's used, e.g. GitHub Actions."
          error={fieldError}
        />
        <div>
          <label htmlFor={`${id}-days`} className="block text-sm font-medium">
            Expires after
          </label>
          <select
            id={`${id}-days`}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="mt-2 min-h-11 rounded-md border border-border bg-background px-3 text-base"
          >
            {lifetimes.map((d) => (
              <option key={d} value={d}>
                {d} days
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Access: read this organization and its members (<code>org:read</code>).
      </p>
      <button type="submit" disabled={create.isPending} className={`mt-4 ${buttonClass.primary}`}>
        {create.isPending ? "Creating token…" : "Create token"}
      </button>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(create.error)}
        </p>
      ) : null}
    </form>
  );
}
