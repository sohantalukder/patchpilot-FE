"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type FormEvent } from "react";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { SelectField } from "@patchpilot/ui/select-field";
import { buttonClass } from "@patchpilot/ui/buttons";
import { OneTimeSecret } from "@patchpilot/ui/one-time-secret";
import { TextField } from "@patchpilot/ui/text-field";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { listStyle } from "../../list-styles";
import { nameError } from "../../name-rule";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

/** Scopes the API knows (ADR-0012, ADR-0013, ADR-0027, ADR-0031), with what each lets a token do. */
const scopeChoices = [
  { scope: "apps:read", label: "Read apps, runtimes and releases", hint: "apps:read" },
  { scope: "releases:write", label: "Register store builds (the CLI's release register)", hint: "releases:write" },
  { scope: "artifacts:write", label: "Upload update files (bundles and assets)", hint: "artifacts:write" },
  { scope: "updates:write", label: "Draft updates and submit their signatures", hint: "updates:write" },
  { scope: "roots:write", label: "Upload signed trust roots (key rotation)", hint: "roots:write" },
  { scope: "deployments:write", label: "Request deployments and publish signed steps", hint: "deployments:write" },
  { scope: "data:read", label: "Read data schemas, revisions and resources", hint: "data:read" },
  { scope: "data:write", label: "Create schemas, draft revisions and upload resources", hint: "data:write" },
  { scope: "store:read", label: "Read store releases and approval requests", hint: "store:read" },
  { scope: "store:write", label: "Report store results and use production approvals", hint: "store:write" },
  { scope: "symbols:write", label: "Upload source maps for readable stack traces", hint: "symbols:write" },
  { scope: "org:read", label: "Read this organization's name", hint: "org:read" },
];
/** What the CLI needs, so the common case is one click. */
const defaultScopes = ["apps:read", "releases:write"];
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
  const [scopes, setScopes] = useState<string[]>(defaultScopes);
  const [scopeError, setScopeError] = useState<string>();
  const [issued, setIssued] = useState<Issued>();
  const create = useMutation({
    mutationFn: (vars: { name: string; lifetimeDays: number; scopes: string[] }) => api.apiTokens.createApiToken({ organizationId: orgId, ...vars }),
    gcTime: 0,
  });
  useEndSessionOnUnauthenticated(create.error);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameError(name, "token");
    setFieldError(problem);
    setScopeError(scopes.length === 0 ? "Choose at least one scope." : undefined);
    if (problem) {
      input.current?.focus();
      return;
    }
    if (scopes.length === 0) return;
    try {
      const res = await create.mutateAsync({ name: name.trim(), lifetimeDays: days, scopes });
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
    <form onSubmit={submit} noValidate aria-label="Create an API token" className={listStyle.panel}>
      <div className="flex flex-wrap items-start gap-4">
        <TextField
          ref={input}
          className="w-full max-w-md"
          label="Token name"
          name="token-name"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name && setFieldError(nameError(name, "token"))}
          hint="Where it's used, e.g. GitHub Actions."
          error={fieldError}
        />
        <SelectField
          className="w-full sm:w-44"
          label="Expires after"
          value={String(days)}
          onValueChange={(v) => setDays(Number(v))}
          options={lifetimes.map((d) => ({ value: String(d), label: `${d} days` }))}
        />
      </div>
      <fieldset className="mt-5" aria-describedby={scopeError ? `${id}-scope-error` : undefined}>
        <legend className="text-sm font-medium">Access</legend>
        {scopeError ? (
          <p id={`${id}-scope-error`} className="mt-1 text-sm text-destructive">
            {scopeError}
          </p>
        ) : null}
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {scopeChoices.map((c) => (
            <label key={c.scope} className="flex min-h-10 cursor-pointer items-start gap-2.5 py-1.5 text-sm">
              <Checkbox
                checked={scopes.includes(c.scope)}
                onCheckedChange={(on) => setScopes(on === true ? [...scopes, c.scope] : scopes.filter((s) => s !== c.scope))}
                className="mt-0.5"
              />
              <span>
                {c.label}
                <code className="block font-mono text-xs text-muted-foreground">{c.hint}</code>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" disabled={create.isPending} className={`mt-5 ${buttonClass.primary}`}>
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
