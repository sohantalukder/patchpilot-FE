"use client";

import type { ApiToken } from "@patchpilot/api/customer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { listStyle } from "../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../session";
import { apiTokenStatus, type ApiTokenStatus } from "./api-token-status";
import { listApiTokens, orgKeys } from "./queries";

const statusCopy: Record<ApiTokenStatus, { label: string; tone: "success" | "neutral" | "warning" }> = {
  active: { label: "Active", tone: "success" },
  expired: { label: "Expired", tone: "warning" },
  revoked: { label: "Revoked", tone: "neutral" },
};

const cols = "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_minmax(9rem,auto)]";

/** Tokens newest first, including expired and revoked ones; active ones can be revoked. */
export function ApiTokenList({ orgId }: { orgId: string }) {
  const tokens = useQuery({ queryKey: orgKeys.apiTokens(orgId), queryFn: () => listApiTokens(orgId) });
  useEndSessionOnUnauthenticated(tokens.error);

  if (tokens.isPending) {
    return (
      <Loading label="Loading tokens…" shape="rows" />
    );
  }
  if (tokens.isError) {
    return <LoadError what="the API tokens" onRetry={() => void tokens.refetch()} retrying={tokens.isFetching} />;
  }
  if (tokens.data.length === 0) {
    return <EmptyState title="No API tokens yet.">Create one above for the CLI or your CI.</EmptyState>;
  }
  const now = new Date();
  return (
    <div className={listStyle.frame}>
      <div aria-hidden className={`${listStyle.head} ${cols}`}>
        <span>Token</span>
        <span>Usage</span>
        <span>Status</span>
        <span className="text-right">Actions</span>
      </div>
      <ul aria-label="API tokens">
        {tokens.data.map((token) => (
          <ApiTokenRow key={token.id} orgId={orgId} token={token} status={apiTokenStatus(token, now)} />
        ))}
      </ul>
    </div>
  );
}

function ApiTokenRow({ orgId, token, status }: { orgId: string; token: ApiToken; status: ApiTokenStatus }) {
  const client = useQueryClient();
  const revoke = useMutation({
    mutationFn: () => api.apiTokens.revokeApiToken({ organizationId: orgId, apiTokenId: token.id }),
    onSuccess: () => client.invalidateQueries({ queryKey: orgKeys.apiTokens(orgId) }),
  });
  useEndSessionOnUnauthenticated(revoke.error);
  const expires = formatTimestamp(token.expireTime);
  const lastUsed = formatTimestamp(token.lastUseTime);
  const { label, tone } = statusCopy[status];
  return (
    <li className={`${listStyle.row} ${cols} border-t first:border-t-0`}>
      <div className="min-w-0">
        <p className="break-words font-semibold">{token.name}</p>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
          {token.prefix}… · {token.scopes.join(" ")}
        </p>
        {revoke.isError ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(revoke.error)}
          </p>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
          {lastUsed ? (
            <>
              Last used <time dateTime={lastUsed.iso}>{lastUsed.text}</time>
            </>
          ) : (
            "Never used"
          )}
          {expires ? (
            <>
              {" · "}
              {status === "expired" ? "Expired" : "Expires"} <time dateTime={expires.iso}>{expires.text}</time>
            </>
          ) : null}
      </p>
      <div>
        <Badge variant={tone}>{label}</Badge>
      </div>
      <div className="flex md:justify-end">
        {status === "active" ? (
          <ConfirmButton label="Revoke" confirmLabel={`Revoke ${token.name}`} onConfirm={() => revoke.mutate()} pending={revoke.isPending} />
        ) : null}
      </div>
    </li>
  );
}
