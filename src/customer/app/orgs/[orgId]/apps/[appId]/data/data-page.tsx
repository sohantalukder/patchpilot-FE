"use client";

import { PageHeader, Section } from "@patchpilot/ui/page";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQuery } from "@tanstack/react-query";
import { useState, type KeyboardEvent } from "react";

import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { OrgPage } from "../../../org-page";
import { getDataRevision, listDataRevisions, orgKeys } from "../../../queries";
import { canWriteData, dataTabs, type DataTab } from "./data-rules";
import { FlagEditor } from "./flag-editor";
import { flagDrafts, flagErrors, type FlagDraft } from "./flag-model";
import { FlagPreview } from "./flag-preview";
import { ResourceList } from "./resource-list";
import { RevisionForm } from "./revision-form";
import { RevisionList } from "./revision-list";
import { SchemaList } from "./schema-list";

/** The app's signed data: schemas and values, flags, resource files and revisions, as tabs that share one flag draft. */
export function DataPage({ orgId, appId, tab }: { orgId: string; appId: string; tab: DataTab }) {
  return <OrgPage orgId={orgId}>{(org) => <DataTabs orgId={orgId} appId={appId} initial={tab} canWrite={canWriteData(org.myRole)} />}</OrgPage>;
}

function DataTabs({ orgId, appId, initial, canWrite }: { orgId: string; appId: string; initial: DataTab; canWrite: boolean }) {
  const [tab, setTab] = useState<DataTab>(initial);
  const [edited, setFlags] = useState<FlagDraft[]>();
  const [revisionSearch, setRevisionSearch] = useState("");
  const revisions = useQuery({ queryKey: orgKeys.dataRevisions(orgId, appId), queryFn: () => listDataRevisions(orgId, appId) });
  const latest = revisions.data?.[0];
  const base = useQuery({ queryKey: orgKeys.dataRevision(orgId, appId, latest?.number ?? 0), queryFn: () => getDataRevision(orgId, appId, latest!.number), enabled: !!latest });
  useEndSessionOnUnauthenticated(revisions.error ?? base.error);

  // Until someone edits them, the flags are the latest revision's, so a new draft starts from what is there.
  const flags = edited ?? flagDrafts(base.data?.flagsJson ?? "");
  const errors = flagErrors(flags);
  const valid = Object.keys(errors).length === 0;

  function select(next: DataTab) {
    setTab(next);
    // Keeps the tab in the address for reloads and links; Next keeps its router in step with history calls.
    window.history.replaceState(null, "", `?tab=${next}`);
  }
  function onKey(event: KeyboardEvent) {
    const i = dataTabs.findIndex((t) => t.id === tab);
    const to = event.key === "ArrowRight" ? i + 1 : event.key === "ArrowLeft" ? i - 1 : -2;
    if (to === -2) return;
    const next = dataTabs[(to + dataTabs.length) % dataTabs.length]!;
    select(next.id);
    document.getElementById(`data-tab-${next.id}`)?.focus();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data"
        description="Remote config, feature flags and resource files for your store builds. You draft revisions here; your CLI signs them with your content key, and each rollout step with your deployment key."
      />
      {canWrite ? null : (
        <p className="rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          You can view data but not change it. Owners, admins and developers create schemas, upload resources and draft revisions.
        </p>
      )}
      <div role="tablist" aria-label="Data" onKeyDown={onKey} className="flex gap-1 overflow-x-auto border-b">
        {dataTabs.map((t) => (
          <button
            key={t.id}
            id={`data-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`data-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            className={`-mb-px h-10 shrink-0 cursor-pointer border-b-2 px-3 text-sm font-medium ${tab === t.id ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
            {t.id === "flags" && edited ? <span className="sr-only"> (edited)</span> : null}
            {t.id === "flags" && edited ? <span aria-hidden className="ml-1.5 inline-block size-1.5 rounded-full bg-warning align-middle" /> : null}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`data-panel-${tab}`} aria-labelledby={`data-tab-${tab}`} className="min-w-0">
        {tab === "config" ? <SchemaList orgId={orgId} appId={appId} canWrite={canWrite} /> : null}
        {tab === "flags" ? (
          <div className="space-y-10">
            <Section
              id="flags"
              title={canWrite ? "Flags for the next revision" : "Flags"}
              description={latest ? `Starting from Revision #${latest.number}. Changes here go into the next draft on the Revisions tab.` : "Changes here go into the next draft on the Revisions tab."}
            >
              {latest && base.isPending ? <p className="text-sm text-muted-foreground">Loading the latest flags…</p> : <FlagEditor flags={flags} onChange={setFlags} errors={errors} readOnly={!canWrite} />}
            </Section>
            <Section id="preview" title="Who gets what" description="Pick a sample device to see which variant each flag serves it. This runs on this page the same way it runs on devices.">
              <FlagPreview appId={appId} flags={flags} valid={valid} />
            </Section>
          </div>
        ) : null}
        {tab === "resources" ? <ResourceList orgId={orgId} appId={appId} canWrite={canWrite} /> : null}
        {tab === "revisions" ? (
          <div className="space-y-10">
            {canWrite ? (
              <Section id="new-revision" title="Draft a revision" description="Values are checked against the schema here and again by PatchPilot. Keys you leave alone keep the value shown.">
                <RevisionForm orgId={orgId} appId={appId} flags={flags} flagsValid={valid} onEditFlags={() => select("flags")} />
              </Section>
            ) : null}
            <Section
              id="revisions"
              title="Revisions"
              description="Newest first. A draft does nothing until it is signed in the CLI and deployed."
              action={<SearchField label="Search revisions" value={revisionSearch} onChange={setRevisionSearch} />}
            >
              <RevisionList orgId={orgId} appId={appId} search={revisionSearch} />
            </Section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
