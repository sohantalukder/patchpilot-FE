"use client";

import type { ApiToken } from "@patchpilot/api/customer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { LoadError } from "@patchpilot/ui/load-error";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { useEndSessionOnUnauthenticated } from "../../session";
import { apiTokenStatus, type ApiTokenStatus } from "./api-token-status";
import { listApiTokens, orgKeys } from "./queries";

const statusCopy: Record<ApiTokenStatus, { label: string; tone: string }> = {
  active: { label: "Active", tone: "text-success" },
  expired: { label: "Expired", tone: "text-muted-foreground" },
  revoked: { label: "Revoked", tone: "text-muted-foreground" },
};

/** Tokens newest first, including expired and revoked ones; active ones can be revoked. */
export function ApiTokenList({ orgId }: { orgId: string }) {
  const tokens = useQuery({ queryKey: orgKeys.apiTokens(orgId), queryFn: () => listApiTokens(orgId) });
  useEndSessionOnUnauthenticated(tokens.error);

  if (tokens.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading tokens…
      </p>
    );
  }
  if (tokens.isError) {
    return <LoadError what="the API tokens" onRetry={() => void tokens.refetch()} retrying={tokens.isFetching} />;
  }
  if (tokens.data.length === 0) {
    return <p className="text-sm text-muted-foreground">No API tokens yet.</p>;
  }
  const now = new Date();
  return (
    <ul aria-label="API tokens" className="divide-y divide-border rounded-lg border border-border bg-card">
      {tokens.data.map((token) => (
        <ApiTokenRow key={token.id} orgId={orgId} token={token} status={apiTokenStatus(token, now)} />
      ))}
    </ul>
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
    <li className={`flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6 ${status === "active" ? "" : "opacity-80"}`}>
      <div className="min-w-0">
        <p className="break-words font-medium">
          {token.name} <span className={`ml-1 text-sm font-normal ${tone}`}>· {label}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          <code className="font-mono">{token.prefix}…</code> · {token.scopes.join(", ")}
        </p>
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
        {revoke.isError ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(revoke.error)}
          </p>
        ) : null}
      </div>
      {status === "active" ? (
        <ConfirmButton label="Revoke" confirmLabel={`Revoke ${token.name}`} onConfirm={() => revoke.mutate()} pending={revoke.isPending} />
      ) : null}
    </li>
  );
}
