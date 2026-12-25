"use client";

import { Section } from "@patchpilot/ui/page";

import { ApiTokenList } from "./api-token-list";
import { CreateApiTokenForm } from "./create-api-token-form";

/** Owners' and admins' API tokens for the CLI and CI: create (secret shown once), list, revoke. */
export function ApiTokens({ orgId }: { orgId: string }) {
  return (
    <div className="space-y-10">
      <Section
        id="new-token"
       
        title="New token"
        description="A token acts only for this organization, within its scopes, until it expires or you revoke it."
      >
        <CreateApiTokenForm orgId={orgId} />
      </Section>
      <Section id="api-tokens" title="Issued tokens" description="Newest first, including expired and revoked tokens.">
        <ApiTokenList orgId={orgId} />
      </Section>
    </div>
  );
}
