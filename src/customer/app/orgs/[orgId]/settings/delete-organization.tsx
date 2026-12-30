"use client";

import type { Organization } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Section } from "@patchpilot/ui/page";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DeleteOrganizationDialog } from "../../../delete-organization-dialog";
import { routes } from "../../../routes";

/** Settings > General for owners: delete the organization (ADR-0038), then go back to the organization list. */
export function DeleteOrganization({ org }: { org: Organization }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <Section id="delete" title="Delete organization" description="Removes its apps, updates, deployments, members, API tokens, billing records and activity for everyone, after 30 days in which an owner can restore it. Installed apps keep the update they run.">
      <button type="button" className={buttonClass.danger} onClick={() => setOpen(true)}>
        Delete organization…
      </button>
      <DeleteOrganizationDialog org={org} open={open} onOpenChange={setOpen} onDeleted={() => router.push(routes.home)} />
    </Section>
  );
}
