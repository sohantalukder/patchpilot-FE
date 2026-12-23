"use client";

import { ApiTokenList } from "./api-token-list";
import { CreateApiTokenForm } from "./create-api-token-form";

/** Owners' and admins' API tokens for the CLI and CI: create (secret shown once), list, revoke. */
export function ApiTokens({ orgId }: { orgId: string }) {
  return (
    <section aria-labelledby="api-tokens-heading" className="space-y-4">
      <div>
        <h2 id="api-tokens-heading" className="font-heading text-lg font-semibold">
          API tokens
        </h2>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          For the CLI and CI. A token acts only for this organization, within its scopes, until it expires or you revoke it.
        </p>
      </div>
      <CreateApiTokenForm orgId={orgId} />
      <ApiTokenList orgId={orgId} />
    </section>
  );
}
