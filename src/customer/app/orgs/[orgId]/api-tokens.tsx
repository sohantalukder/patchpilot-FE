"use client";

import { Section } from "@patchpilot/ui/page";
import { SearchField } from "@patchpilot/ui/search-field";
import { useState } from "react";

import { ApiTokenList } from "./api-token-list";
import { CreateApiTokenForm } from "./create-api-token-form";

/** Owners' and admins' API tokens for the CLI and CI: create (secret shown once), list, revoke. */
export function ApiTokens({ orgId }: { orgId: string }) {
  const [search, setSearch] = useState("");
  return (
    <div className="space-y-10">
      <Section
        id="new-token"
       
        title="New token"
        description="A token acts only for this organization, within its scopes, until it expires or you revoke it."
      >
        <CreateApiTokenForm orgId={orgId} />
      </Section>
      <Section
        id="api-tokens"
        title="Issued tokens"
        description="Newest first, including expired and revoked tokens."
        action={<SearchField label="Search by name or prefix" value={search} onChange={setSearch} />}
      >
        <ApiTokenList orgId={orgId} search={search} />
      </Section>
    </div>
  );
}
