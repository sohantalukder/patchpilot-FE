"use client";

import type { Webhook } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { helpLinks } from "@patchpilot/ui/help-links";
import { LoadError } from "@patchpilot/ui/load-error";
import { OneTimeSecret } from "@patchpilot/ui/one-time-secret";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { listStyle } from "../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../session";
import { orgKeys } from "../queries";
import { WebhookDeliveries } from "./webhook-deliveries";
import { WebhookForm } from "./webhook-form";
import { eventLabel } from "./webhook-rules";

/** Endpoints per page; the API allows up to 200. */
const pageSize = 50;

const guide = `${helpLinks[0]!.href}/webhooks`;

/**
 * Alert webhooks (ADR-0026), for owners and admins: signed HTTPS requests when deployments change state, a guardrail
 * pauses a rollout or the month's activations near the plan's limit. Endpoints are named by their URL, never an ID.
 */
export function Webhooks({ orgId }: { orgId: string }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const hooks = useQuery({
    queryKey: [...orgKeys.webhooks(orgId), query, pages.token],
    queryFn: () => api.webhooks.listWebhooks({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(hooks.error);
  return (
    <Section
      id="webhooks"
      title="Webhooks"
      description="PatchPilot posts a signed JSON request to your HTTPS endpoint when a deployment changes state, a guardrail pauses a rollout, or this month's activations reach 80% or 100% of your plan. Slack incoming-webhook URLs work too, with our JSON."
      action={hooks.data?.enabled ? <SearchField label="Search by URL" value={search} onChange={setSearch} /> : undefined}
    >
      <p className="mb-4 text-sm">
        <a href={guide} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4">
          How to verify the signature
        </a>
      </p>
      {hooks.isPending ? (
        <Loading label="Loading webhooks…" shape="rows" />
      ) : hooks.isError ? (
        <LoadError what="the webhooks" onRetry={() => void hooks.refetch()} retrying={hooks.isFetching} />
      ) : !hooks.data.enabled ? (
        <EmptyState title="Webhooks aren't switched on for this PatchPilot server." />
      ) : (
        <div className="space-y-6">
          <WebhookForm orgId={orgId} eventTypes={hooks.data.eventTypes} />
          {hooks.data.webhooks.length === 0 && !query ? (
            <EmptyState title="No endpoints yet.">Add one above to get alerts outside the console.</EmptyState>
          ) : (
            <div className="space-y-3">
              {hooks.data.webhooks.length === 0 ? (
                <EmptyState title="Nothing matches.">Try part of the endpoint&apos;s address.</EmptyState>
              ) : (
                <div aria-busy={hooks.isFetching}>
                  <ul aria-label="Webhook endpoints" className="space-y-4">
                    {hooks.data.webhooks.map((w) => (
                      <Endpoint key={w.id} orgId={orgId} hook={w} />
                    ))}
                  </ul>
                  <Pager page={pages.page} nextToken={hooks.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={hooks.isFetching} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

function Endpoint({ orgId, hook }: { orgId: string; hook: Webhook }) {
  const client = useQueryClient();
  const [secret, setSecret] = useState<string>();
  const refresh = () => client.invalidateQueries({ queryKey: orgKeys.webhooks(orgId) });
  const ids = { organizationId: orgId, webhookId: hook.id };
  const rotate = useMutation({ mutationFn: () => api.webhooks.rotateWebhookSecret(ids), gcTime: 0, onSuccess: (r) => (setSecret(r.secret), refresh()) });
  const remove = useMutation({ mutationFn: () => api.webhooks.deleteWebhook(ids), onSuccess: refresh });
  const test = useMutation({
    mutationFn: () => api.webhooks.sendTestWebhook(ids),
    onSuccess: () => client.invalidateQueries({ queryKey: orgKeys.webhookDeliveries(orgId, hook.id) }),
  });
  const failure = rotate.error ?? remove.error ?? test.error;
  useEndSessionOnUnauthenticated(failure);
  const created = formatTimestamp(hook.createTime);
  const rotated = formatTimestamp(hook.rotateTime);
  return (
    <li className={listStyle.panel}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="break-all font-mono text-sm font-semibold">{hook.url}</p>
          <p className="mt-1 text-sm text-muted-foreground">{hook.eventTypes.map(eventLabel).join(" · ")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Secret <span className="font-mono">{hook.secretHint}…</span>
            {created ? (
              <>
                {" · added "}
                <time dateTime={created.iso}>{created.text}</time>
              </>
            ) : null}
            {rotated ? (
              <>
                {" · rotated "}
                <time dateTime={rotated.iso}>{rotated.text}</time>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass.secondary} disabled={test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? "Sending…" : "Send test event"}
          </button>
          <ConfirmButton label="Rotate secret" confirmLabel="Rotate now; the old secret stops working" onConfirm={() => rotate.mutate()} pending={rotate.isPending} />
          <ConfirmButton label="Delete" confirmLabel="Delete this endpoint" onConfirm={() => remove.mutate()} pending={remove.isPending} />
        </div>
      </div>
      {test.isSuccess ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Test event queued; it shows below within a few seconds.
        </p>
      ) : null}
      {failure ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(failure)}
        </p>
      ) : null}
      {secret ? (
        <div className="mt-4">
          <OneTimeSecret title="Secret rotated." label="New signing secret" value={secret} onDone={() => setSecret(undefined)}>
            Requests are signed with it from now on; the old secret no longer verifies. It&apos;s shown only once.
          </OneTimeSecret>
        </div>
      ) : null}
      <WebhookDeliveries orgId={orgId} webhookId={hook.id} />
    </li>
  );
}
