"use client";

import type { DataRevision, DataSchema } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { formatTimestamp } from "../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { platformLabel } from "../../../app-rules";
import { getDataRevision, listDataRevisions, listDataSchemas, orgKeys } from "../../../queries";
import { DataTable, Td, Th, Tr } from "../data-table";
import { isDraft, revisionLabel } from "./data-rules";
import { SchemaForm } from "./schema-form";
import { keyLimits, parseKeys, schemaLabel } from "./schema-rules";
import { fromJsonText, fromValue, typeLabel } from "./value-rules";

/** The Config tab: each schema major with its keys and the values of its latest revision, and creating a schema. */
export function SchemaList({ orgId, appId, canWrite }: { orgId: string; appId: string; canWrite: boolean }) {
  const [creating, setCreating] = useState(false);
  const schemas = useQuery({ queryKey: orgKeys.dataSchemas(orgId, appId), queryFn: () => listDataSchemas(orgId, appId) });
  const revisions = useQuery({ queryKey: orgKeys.dataRevisions(orgId, appId), queryFn: () => listDataRevisions(orgId, appId) });
  useEndSessionOnUnauthenticated(schemas.error ?? revisions.error);

  if (schemas.isPending) return <Loading label="Loading schemas…" shape="rows" />;
  if (schemas.isError) return <LoadError what="the schemas" onRetry={() => void schemas.refetch()} retrying={schemas.isFetching} />;

  const latest = (s: DataSchema) => revisions.data?.find((r) => r.schema?.name === s.name && r.schema.major === s.major);
  return (
    <div className="space-y-8">
      {creating ? (
        <SchemaForm orgId={orgId} appId={appId} onDone={() => setCreating(false)} />
      ) : canWrite ? (
        <button type="button" className={buttonClass.primary} onClick={() => setCreating(true)}>
          <Plus aria-hidden />
          New schema
        </button>
      ) : null}
      {schemas.data.length === 0 ? (
        <EmptyState title="No schemas yet.">
          A schema lists the config keys a build reads, with their types and defaults. {canWrite ? "Create one to start." : "An owner, admin or developer can create one."}
        </EmptyState>
      ) : (
        schemas.data.map((s) => <SchemaCard key={schemaLabel(s)} orgId={orgId} appId={appId} schema={s} latest={latest(s)} />)
      )}
    </div>
  );
}

function SchemaCard({ orgId, appId, schema, latest }: { orgId: string; appId: string; schema: DataSchema; latest?: DataRevision }) {
  const rev = useQuery({
    queryKey: orgKeys.dataRevision(orgId, appId, latest?.number ?? 0),
    queryFn: () => getDataRevision(orgId, appId, latest!.number),
    enabled: !!latest,
  });
  const keys = parseKeys(schema.keysJson);
  const created = formatTimestamp(schema.createTime);
  const label = schemaLabel(schema);
  const current = new Map((rev.data?.config ?? []).map((c) => [c.key, c]));
  return (
    <section aria-labelledby={`schema-${label}`} className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id={`schema-${label}`} className="font-mono text-[15px] font-semibold">
          {label}
        </h3>
        <p className="text-sm text-muted-foreground">
          {keys.length === 1 ? "1 key" : `${keys.length} keys`}
          {created ? (
            <>
              {" · created "}
              <time dateTime={created.iso}>{created.text}</time>
            </>
          ) : null}
          {latest ? ` · values from ${revisionLabel(latest.number)} (${platformLabel(latest.platform)}${isDraft(latest) ? ", draft" : ""})` : " · no revision yet"}
        </p>
      </div>
      {keys.length === 0 ? (
        <EmptyState title="This schema has no keys." />
      ) : (
        <DataTable
          minWidth="40rem"
          head={
            <>
              <Th>Key</Th>
              <Th>Current value</Th>
              <Th>Default</Th>
              <Th>Type</Th>
              <Th>Limits</Th>
            </>
          }
        >
          {keys.map((k) => {
            const now = current.get(k.key);
            return (
              <Tr key={k.key}>
                <Td>
                  <span className="font-mono text-[13px]">{k.key}</span>
                  {k.description ? <span className="block max-w-[40ch] text-xs text-muted-foreground">{k.description}</span> : null}
                </Td>
                <Td className="max-w-[16rem] truncate font-mono text-[13px]">{now ? fromJsonText(k.type, now.valueJson) : latest && rev.isPending ? "…" : "—"}</Td>
                <Td className="max-w-[16rem] truncate font-mono text-[13px] text-muted-foreground">{fromValue(k.type, k.default)}</Td>
                <Td>
                  <Badge variant="neutral">{typeLabel[k.type]}</Badge>
                </Td>
                <Td className="text-muted-foreground">{keyLimits(k) || "—"}</Td>
              </Tr>
            );
          })}
        </DataTable>
      )}
    </section>
  );
}
