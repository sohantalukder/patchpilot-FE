"use client";

import { Platform, type App } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { listStyle } from "../../list-styles";
import { nameError } from "../../name-rule";
import { useEndSessionOnUnauthenticated } from "../../session";
import { platformLabel, slugError, slugFromName, storeIdError } from "./app-rules";
import { orgKeys } from "./queries";

const platforms = [Platform.ANDROID, Platform.IOS];

/** Which of the wizard's two steps is showing; the current one is announced with aria-current. */
function Steps({ current }: { current: 1 | 2 }) {
  const steps = ["App details", "Connect the CLI"];
  return (
    <ol aria-label="Register app steps" className="mb-5 flex flex-wrap gap-x-6 gap-y-2 border-b pb-4 text-sm">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "next";
        return (
          <li key={label} aria-current={state === "current" ? "step" : undefined} className="flex items-center gap-2">
            <span
              aria-hidden
              className={`grid size-6 place-items-center rounded-sm font-mono text-xs font-medium ${
                state === "next" ? "border text-muted-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              {n}
            </span>
            <span className={state === "next" ? "text-muted-foreground" : "font-semibold"}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

type Errors = Partial<Record<"name" | "slug" | "platforms" | `store-${Platform}`, string>>;

/** Registers an app in two steps: details, then the CLI's next steps. */
export function RegisterAppForm({ orgId, onClose }: { orgId: string; onClose: () => void }) {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [enabled, setEnabled] = useState<Record<number, boolean>>({ [Platform.ANDROID]: true, [Platform.IOS]: true });
  const [storeIds, setStoreIds] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [created, setCreated] = useState<App>();
  const register = useMutation({
    mutationFn: () =>
      api.apps.createApp({
        organizationId: orgId,
        name: name.trim(),
        slug,
        platforms: platforms.filter((p) => enabled[p]).map((p) => ({ platform: p, storeId: (storeIds[p] ?? "").trim() })),
      }),
    onSuccess: (res) => {
      setCreated(res.app);
      void client.invalidateQueries({ queryKey: orgKeys.apps(orgId) });
    },
    onError: (error) => {
      if (rpcCode(error) === "already_exists") setErrors({ slug: "Another app in this organization already uses this slug." });
    },
  });
  useEndSessionOnUnauthenticated(register.error);

  function validate(): Errors {
    const next: Errors = { name: nameError(name, "app"), slug: slugError(slug) };
    const chosen = platforms.filter((p) => enabled[p]);
    if (chosen.length === 0) next.platforms = "Choose at least one platform.";
    for (const p of chosen) next[`store-${p}`] = storeIdError(storeIds[p] ?? "", p);
    return next;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    register.mutate();
  }

  if (created) {
    const appHref = `/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(created.id)}`;
    return (
      <div className={listStyle.panel}>
        <Steps current={2} />
        <p className="font-semibold">Registered {created.name}.</p>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Next, link your project with the PatchPilot CLI. React Native apps register each store build for code updates; Flutter, Kotlin, Swift
          and KMP apps ship config, flags and files from the app&apos;s Data page. Production and staging channels were created; production is
          protected.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-md border bg-muted/50 p-4 font-mono text-[13px] leading-6">
          {`patchpilot login --api-url <API URL>\npatchpilot init --app ${created.slug}\npatchpilot doctor\npatchpilot release register --platform android --version 1.0.0 --build 1`}
        </pre>
        <p className="mt-2 text-sm text-muted-foreground">The CLI needs an API token with the apps:read and releases:write scopes.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={appHref} className={buttonClass.primary}>
            Open {created.name}
          </Link>
          <button type="button" onClick={onClose} className={buttonClass.secondary}>
            Done
          </button>
        </div>
      </div>
    );
  }

  const failed = register.isError && rpcCode(register.error) !== "already_exists";
  return (
    <form onSubmit={submit} noValidate aria-label="Register an app" className={`space-y-5 ${listStyle.panel}`}>
      <Steps current={1} />
      <TextField
        label="App name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!slugEdited) setSlug(slugFromName(e.target.value));
        }}
        error={errors.name}
      />
      <TextField
        label="Slug"
        value={slug}
        spellCheck={false}
        onChange={(e) => {
          setSlug(e.target.value);
          setSlugEdited(true);
        }}
        hint="Used by the CLI (patchpilot init --app <slug>). Can't be changed later."
        error={errors.slug}
      />
      <fieldset aria-describedby={errors.platforms ? "platforms-error" : undefined}>
        <legend className="text-sm font-medium">Platforms</legend>
        {errors.platforms ? (
          <p id="platforms-error" className="mt-1 text-sm text-destructive">
            {errors.platforms}
          </p>
        ) : null}
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          {platforms.map((p) => (
            <div key={p} className="rounded-lg border p-4 transition-colors has-[[data-state=checked]]:border-foreground/25 has-[[data-state=checked]]:bg-muted/40">
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm font-semibold">
                <Checkbox checked={!!enabled[p]} onCheckedChange={(on) => setEnabled({ ...enabled, [p]: on === true })} />
                {platformLabel(p)}
              </label>
              {enabled[p] ? (
                <TextField
                  className="mt-2"
                  label={p === Platform.IOS ? "Bundle ID" : "Application ID"}
                  value={storeIds[p] ?? ""}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="com.example.app"
                  onChange={(e) => setStoreIds({ ...storeIds, [p]: e.target.value })}
                  error={errors[`store-${p}`]}
                />
              ) : null}
            </div>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={register.isPending} className={buttonClass.primary}>
          {register.isPending ? "Registering…" : "Register app"}
        </button>
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Cancel
        </button>
      </div>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(register.error, { invalid_argument: "The API rejected these details. Check the name, slug and store IDs.", aborted: "Your plan's app limit is reached. Choose a bigger plan under Billing to add more." })}
        </p>
      ) : null}
    </form>
  );
}
