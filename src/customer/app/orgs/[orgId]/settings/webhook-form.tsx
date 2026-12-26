"use client";

import { rpcCode, problemOf } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { OneTimeSecret } from "@patchpilot/ui/one-time-secret";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { listStyle } from "../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../session";
import { orgKeys } from "../queries";
import { defaultEvents, offeredGroups, urlError } from "./webhook-rules";

/** Adds an endpoint. Its signing secret lives only in this component's state until Done. */
export function WebhookForm({ orgId, eventTypes }: { orgId: string; eventTypes: string[] }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [url, setUrl] = useState("");
  const [urlProblem, setUrlProblem] = useState<string>();
  const [events, setEvents] = useState(defaultEvents.filter((e) => eventTypes.includes(e)));
  const [eventsProblem, setEventsProblem] = useState<string>();
  const [secret, setSecret] = useState<string>();
  const create = useMutation({
    mutationFn: (vars: { url: string; eventTypes: string[] }) => api.webhooks.createWebhook({ organizationId: orgId, ...vars }),
    gcTime: 0,
  });
  useEndSessionOnUnauthenticated(create.error);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = urlError(url);
    setUrlProblem(problem);
    setEventsProblem(events.length === 0 ? "Choose at least one event." : undefined);
    if (problem) {
      input.current?.focus();
      return;
    }
    if (events.length === 0) return;
    try {
      const res = await create.mutateAsync({ url: url.trim(), eventTypes: events });
      setSecret(res.secret);
      create.reset();
      setUrl("");
      void client.invalidateQueries({ queryKey: orgKeys.webhooks(orgId) });
    } catch (error) {
      if (rpcCode(error) === "invalid_argument") {
        setUrlProblem(refusal(error));
        input.current?.focus();
      }
    }
  }

  if (secret) {
    return (
      <OneTimeSecret title="Endpoint added." label="Signing secret" value={secret} onDone={() => setSecret(undefined)}>
        Copy it into your receiver now; it&apos;s shown only once. Every request carries a <code>PatchPilot-Signature</code> header made with it.
      </OneTimeSecret>
    );
  }

  const failed = create.isError && rpcCode(create.error) !== "invalid_argument";
  return (
    <form onSubmit={submit} noValidate aria-label="Add a webhook endpoint" className={listStyle.panel}>
      <TextField
        ref={input}
        className="w-full max-w-xl"
        label="Endpoint URL"
        name="webhook-url"
        type="url"
        inputMode="url"
        autoComplete="off"
        placeholder="https://hooks.example.com/patchpilot"
        value={url}
        onChange={(e) => (setUrl(e.target.value), setUrlProblem(undefined))}
        onBlur={() => url && setUrlProblem(urlError(url))}
        hint="HTTPS on port 443, reachable from the internet."
        error={urlProblem}
      />
      <fieldset className="mt-5" aria-describedby={eventsProblem ? `${id}-events-error` : undefined}>
        <legend className="text-sm font-medium">Send these events</legend>
        {eventsProblem ? (
          <p id={`${id}-events-error`} className="mt-1 text-sm text-destructive">
            {eventsProblem}
          </p>
        ) : null}
        <div className="mt-3 space-y-5">
          {offeredGroups(eventTypes).map((group) => {
            const types = group.events.map((e) => e.type);
            const chosen = types.filter((t) => events.includes(t)).length;
            return (
              <fieldset key={group.title}>
                <div className="flex items-baseline justify-between gap-3 border-b border-border pb-1.5">
                  <legend className="text-sm font-medium text-foreground">{group.title}</legend>
                  <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    onClick={() => setEvents(chosen === types.length ? events.filter((e) => !types.includes(e)) : [...new Set([...events, ...types])])}
                    aria-label={`${chosen === types.length ? "Clear" : "Choose all"} ${group.title.toLowerCase()} events`}
                  >
                    {chosen === types.length ? "Clear" : "Choose all"}
                  </button>
                </div>
                <div className="mt-1 grid gap-x-6 sm:grid-cols-2">
                  {group.events.map((e) => (
                    <label key={e.type} className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2 text-sm">
                      <Checkbox
                        checked={events.includes(e.type)}
                        onCheckedChange={(on) => (setEvents(on === true ? [...events, e.type] : events.filter((x) => x !== e.type)), setEventsProblem(undefined))}
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium">{e.label}</span>
                        {e.hint ? <span className="block text-muted-foreground">{e.hint}</span> : null}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>
      </fieldset>
      <button type="submit" disabled={create.isPending} className={`mt-5 ${buttonClass.primary}`}>
        {create.isPending ? "Adding endpoint…" : "Add endpoint"}
      </button>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(create.error)}
        </p>
      ) : null}
    </form>
  );
}

/** The API's reason for refusing a URL, without its "invalid argument: webhook URL refused:" prefix. */
function refusal(error: unknown) {
  const detail = problemOf(error)?.detail ?? "";
  const reason = detail.split(": ").at(-1);
  return reason ? `PatchPilot can't send to this URL: ${reason}.` : "PatchPilot can't send to this URL.";
}
