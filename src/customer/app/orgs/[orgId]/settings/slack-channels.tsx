"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { listStyle } from "../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../session";

/** The query key of the organization's Slack channels. */
const slackKey = (orgId: string) => ["slack-channels", orgId] as const;

/** Whether a URL looks like a Slack incoming webhook; the API checks the same. */
export function isSlackHook(url: string): boolean {
  return /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9_/-]{10,300}$/.test(url.trim());
}

/**
 * Slack channels for monitors (ADR-0048), for owners and admins: a name and the channel's incoming-webhook URL, which
 * is kept sealed and never shown again. Monitors pick channels by name.
 */
export function SlackChannels({ orgId }: { orgId: string }) {
  const client = useQueryClient();
  const list = useQuery({ queryKey: slackKey(orgId), queryFn: () => api.webhooks.listSlackChannels({ organizationId: orgId }) });
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const refresh = () => {
    void client.invalidateQueries({ queryKey: slackKey(orgId) });
    void client.invalidateQueries({ queryKey: ["monitor-targets", orgId] });
  };
  const add = useMutation({
    mutationFn: () => api.webhooks.createSlackChannel({ organizationId: orgId, name: name.trim(), url: url.trim() }),
    gcTime: 0,
    onSuccess: () => {
      setName("");
      setUrl("");
      refresh();
    },
  });
  const remove = useMutation({ mutationFn: (id: string) => api.webhooks.deleteSlackChannel({ organizationId: orgId, id }), onSuccess: refresh });
  useEndSessionOnUnauthenticated(list.error ?? add.error ?? remove.error);
  const badUrl = url.trim() !== "" && !isSlackHook(url);

  let body;
  if (list.isPending) body = <Loading label="Loading Slack channels…" shape="rows" />;
  else if (list.isError) body = <LoadError what="the Slack channels" onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  else if (list.data.channels.length === 0) body = <EmptyState title="No Slack channels yet.">Add one above, then pick it in a monitor.</EmptyState>;
  else {
    body = (
      <ul aria-label="Slack channels" className="space-y-3">
        {list.data.channels.map((c) => {
          const added = formatTimestamp(c.createTime);
          return (
            <li key={c.id} className={`${listStyle.panel} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="font-medium break-words">{c.name}</p>
                {added ? (
                  <p className="text-xs text-muted-foreground">
                    Added <time dateTime={added.iso}>{added.text}</time>
                  </p>
                ) : null}
              </div>
              <ConfirmButton label="Delete" confirmLabel={`Delete ${c.name}; monitors stop posting there`} onConfirm={() => remove.mutate(c.id)} pending={remove.isPending && remove.variables === c.id} />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Section id="slack" title="Slack channels" description="Monitors post their alerts to these. Create an incoming webhook for the channel in Slack and paste its URL here; it isn't shown again.">
      <form
        className="mb-4 grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && isSlackHook(url)) add.mutate();
        }}
      >
        <TextField label="Name" value={name} maxLength={80} placeholder="#mobile-alerts" onChange={(e) => setName(e.target.value)} />
        <TextField label="Incoming-webhook URL" value={url} type="url" autoComplete="off" spellCheck={false} onChange={(e) => setUrl(e.target.value)}
          error={badUrl ? "It starts with https://hooks.slack.com/services/" : undefined} />
        <button type="submit" className={`${buttonClass.primary} sm:mt-7`} disabled={add.isPending || !name.trim() || !isSlackHook(url)}>
          {add.isPending ? "Adding…" : "Add channel"}
        </button>
      </form>
      {add.isError || remove.isError ? (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {actionErrorMessage(add.error ?? remove.error, { aborted: "An organization can have 50 Slack channels; delete one first." })}
        </p>
      ) : null}
      {body}
    </Section>
  );
}
