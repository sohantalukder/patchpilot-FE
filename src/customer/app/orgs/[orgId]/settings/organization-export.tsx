"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Section } from "@patchpilot/ui/page";
import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { signInHref } from "../../../sign-in-card";

/** Hands the browser a file to save, from bytes already in memory. */
function save(bytes: Uint8Array, fileName: string) {
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/zip" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Organization data export (ADR-0025): a zip of JSON files the API builds on request, for owners and admins after a
 * recent sign-in. The file never touches PatchPilot's storage; it goes straight to this browser.
 */
export function OrganizationExport({ orgId }: { orgId: string }) {
  const run = useMutation({
    mutationFn: () => api.exports.exportOrganization({ organizationId: orgId }),
    onSuccess: (d) => save(d.archive, d.fileName),
  });
  return (
    <Section
      id="export"
      title="Export data"
      description="Download this organization's data as a zip of JSON files: members, apps, channels, releases, updates, deployments with their history, the newest 10,000 activity entries, API token details (never the tokens) and billing. Signed files and app bundles aren't included. One export every 5 minutes."
    >
      <div className="space-y-3">
        <button type="button" className={buttonClass.secondary} disabled={run.isPending} onClick={() => run.mutate()}>
          <Download aria-hidden className="size-4" />
          {run.isPending ? "Preparing export…" : "Download export"}
        </button>
        <p role="status" className="text-sm text-muted-foreground">
          {run.isSuccess ? `Saved ${run.data.fileName}.` : ""}
        </p>
        {run.error ? (
          rpcCode(run.error) === "failed_precondition" ? (
            <p role="alert" className="text-sm text-warning">
              Confirm it&apos;s you first:{" "}
              <a href={signInHref(window.location.pathname, true)} className="font-medium underline">
                sign in again
              </a>
              , then download the export.
            </p>
          ) : (
            <p role="alert" className="text-sm text-destructive">
              {actionErrorMessage(run.error, { permission_denied: "Only owners and admins export the organization's data." })}
            </p>
          )
        ) : null}
      </div>
    </Section>
  );
}
