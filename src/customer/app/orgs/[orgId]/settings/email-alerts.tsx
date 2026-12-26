"use client";

import { Skeleton } from "@patchpilot/ui/components/skeleton";
import { Section } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { useMe } from "../../../session";
import { eventLabel, offeredGroups } from "./webhook-rules";

/**
 * The signed-in member's own alert emails in this organization (ADR-0026 amendment). The API offers only the events
 * their role may see; each switch saves at once. Mail goes to their verified sign-in address only.
 */
export function EmailAlerts({ orgId }: { orgId: string }) {
  const me = useMe();
  const client = useQueryClient();
  const key = ["orgs", orgId, "email-alerts"] as const;
  const current = useQuery({ queryKey: key, queryFn: () => api.emailAlerts.getEmailAlerts({ organizationId: orgId }) });
  const save = useMutation({
    mutationFn: (eventTypes: string[]) => api.emailAlerts.setEmailAlerts({ organizationId: orgId, eventTypes }),
    onSuccess: (data) => client.setQueryData(key, data),
  });

  if (current.isPending) return <Skeleton className="h-64 w-full max-w-3xl rounded-xl" />;
  if (current.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {actionErrorMessage(current.error)}
      </p>
    );
  }
  const chosen = save.isPending ? save.variables : current.data.eventTypes;
  const toggle = (type: string, on: boolean) => save.mutate(on ? [...chosen, type] : chosen.filter((t) => t !== type));

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm shadow-xs">
        <span className="flex min-w-0 items-center gap-2.5 text-muted-foreground">
          <Mail aria-hidden className="size-4 shrink-0" />
          <span className="truncate">
            Sent to <span className="font-medium text-foreground">{me?.email || "your sign-in email"}</span>
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span role="status" className="text-xs text-muted-foreground">
            {save.isPending ? "Saving…" : `${chosen.length === 0 ? "All off" : `${chosen.length} on`}${save.isSuccess ? " · Saved" : ""}`}
          </span>
          {chosen.length > 0 ? (
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => save.mutate([])}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Turn all off
            </button>
          ) : null}
        </span>
      </div>
      {save.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(save.error)}
        </p>
      ) : null}

      {offeredGroups(current.data.available).map((group) => (
        <Section key={group.title} id={group.title.toLowerCase().replace(/\s+/g, "-")} title={group.title}>
          <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card shadow-xs">
            {group.events.map((e) => {
              const on = chosen.includes(e.type);
              return (
                <label key={e.type} className="flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{e.label}</span>
                    {e.hint ? <span className="block text-sm text-muted-foreground">{e.hint}</span> : null}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`Email me: ${eventLabel(e.type)}`}
                    disabled={save.isPending}
                    onClick={() => toggle(e.type, !on)}
                    className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 data-[on=true]:bg-brand data-[on=false]:bg-muted-foreground/30"
                    data-on={on}
                  >
                    <span aria-hidden className={`size-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${on ? "translate-x-5.5" : "translate-x-0.5"}`} />
                  </button>
                </label>
              );
            })}
          </div>
        </Section>
      ))}
      <p className="text-xs text-muted-foreground">
        Emails come only for this organization. Usage emails need a role that can see billing.
      </p>
    </div>
  );
}
