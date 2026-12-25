"use client";

import { Platform, type DataRevision } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { formatBytes } from "@patchpilot/ui/file-picker";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { listStyle } from "../../../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { platformLabel } from "../../../app-rules";
import { getApp, getDataRevision, listDataResources, listDataRevisions, listDataSchemas, orgKeys } from "../../../queries";
import { CliCommand } from "../cli-command";
import { shortId } from "../update-status";
import { refusalField, revisionLabel, signCommand } from "./data-rules";
import { flagsJson, type FlagDraft } from "./flag-model";
import { checkValue, parseKeys, schemaLabel } from "./schema-rules";
import { ValueInput } from "./value-input";
import { fromJsonText, fromValue, toValue } from "./value-rules";

type Props = {
  orgId: string;
  appId: string;
  /** The flags from the Flags tab. */
  flags: FlagDraft[];
  flagsValid: boolean;
  onEditFlags: () => void;
};

/** Drafts a revision from config values, the Flags tab's flags and verified resources. The CLI signs it later. */
export function RevisionForm({ orgId, appId, flags, flagsValid, onEditFlags }: Props) {
  const client = useQueryClient();
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const schemas = useQuery({ queryKey: orgKeys.dataSchemas(orgId, appId), queryFn: () => listDataSchemas(orgId, appId) });
  const revisions = useQuery({ queryKey: orgKeys.dataRevisions(orgId, appId), queryFn: () => listDataRevisions(orgId, appId) });
  const resources = useQuery({ queryKey: orgKeys.dataResources(orgId, appId), queryFn: () => listDataResources(orgId, appId) });
  const [platformChoice, setPlatform] = useState<string>();
  const [schemaChoice, setSchema] = useState<string>();
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<DataRevision>();
  const draft = useMutation({ mutationFn: (req: Parameters<typeof api.data.createRevisionDraft>[0]) => api.data.createRevisionDraft(req) });
  useEndSessionOnUnauthenticated(app.error ?? schemas.error ?? draft.error);

  const platform = platformChoice ?? String(app.data?.platforms[0]?.platform ?? Platform.ANDROID);
  const schema = schemas.data?.find((s) => schemaLabel(s) === schemaChoice) ?? schemas.data?.[0];
  const base = revisions.data?.find((r) => r.schema?.name === schema?.name && r.schema?.major === schema?.major && String(r.platform) === platform);
  const baseRev = useQuery({ queryKey: orgKeys.dataRevision(orgId, appId, base?.number ?? 0), queryFn: () => getDataRevision(orgId, appId, base!.number), enabled: !!base });

  if (app.isPending || schemas.isPending) return <Loading label="Loading…" shape="text" />;
  if (app.isError || schemas.isError) return <LoadError what="the schemas" onRetry={() => void (app.refetch(), schemas.refetch())} retrying={app.isFetching || schemas.isFetching} />;
  if (!schema) return <EmptyState title="Create a schema first.">A revision fills in the keys of one schema. Add one on the Config tab.</EmptyState>;

  if (created) {
    return (
      <div className={`${listStyle.panel} space-y-3`} role="status">
        <p className="font-medium">{revisionLabel(created.number)} drafted. Waiting for signature.</p>
        <p className="text-sm text-muted-foreground">Sign it where your content key lives; nothing reaches devices until it is signed and deployed.</p>
        <CliCommand command={signCommand(created.number)} />
        <button type="button" className={buttonClass.secondary} onClick={() => (setCreated(undefined), setEdited({}), setPlaced({}))}>
          Draft another
        </button>
      </div>
    );
  }

  const keys = parseKeys(schema.keysJson);
  const current = new Map((baseRev.data?.config ?? []).map((c) => [c.key, c.valueJson]));
  const valueOf = (k: (typeof keys)[number]) => edited[k.key] ?? (current.has(k.key) ? fromJsonText(k.type, current.get(k.key)!) : fromValue(k.type, k.default));
  const ready = (resources.data ?? []).filter((r) => r.status === "verified");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    for (const k of keys) {
      const e = checkValue(k, valueOf(k));
      if (e) next[k.key] = e;
    }
    const paths = Object.values(placed).map((p) => p.trim());
    for (const [id, path] of Object.entries(placed)) {
      if (!path.trim() || path.startsWith("/") || path.split("/").some((s) => s === "" || s === "." || s === "..")) next[`resource:${id}`] = "A relative path such as img/logo.png.";
      else if (paths.filter((p) => p.toLowerCase() === path.trim().toLowerCase()).length > 1) next[`resource:${id}`] = "Another resource has this path.";
    }
    setErrors(next);
    if (Object.keys(next).length || !flagsValid) return;
    try {
      const res = await draft.mutateAsync({
        organizationId: orgId,
        appId,
        platform: Number(platform) as Platform,
        schema: { name: schema!.name, major: schema!.major },
        valuesJson: JSON.stringify(Object.fromEntries(keys.map((k) => [k.key, toValue(k.type, valueOf(k))]))),
        flagsJson: flags.length ? flagsJson(flags) : "",
        resources: Object.entries(placed).map(([resourceId, path]) => ({ resourceId, path: path.trim() })),
      });
      void client.invalidateQueries({ queryKey: orgKeys.dataRevisions(orgId, appId) });
      setCreated(res.revision);
    } catch (error) {
      if (rpcCode(error) !== "invalid_argument") return;
      const at = refusalField(error, keys.map((k) => k.key));
      if (at.name) setErrors({ [at.name]: at.message ?? "" });
    }
  }

  const refusedAtField = draft.isError && rpcCode(draft.error) === "invalid_argument" && Object.values(errors).some(Boolean);
  return (
    <form onSubmit={submit} noValidate aria-label="New revision" className={`${listStyle.panel} space-y-6`}>
      <div className="flex flex-wrap gap-4">
        <SelectField
          className="w-full sm:w-48"
          label="Platform"
          value={platform}
          onValueChange={(p) => (setPlatform(p), setEdited({}))}
          options={(app.data.platforms.length ? app.data.platforms.map((p) => p.platform) : [Platform.ANDROID, Platform.IOS]).map((p) => ({ value: String(p), label: platformLabel(p) }))}
        />
        <SelectField className="w-full sm:w-60" label="Schema" value={schemaLabel(schema)} onValueChange={(s) => (setSchema(s), setEdited({}))} options={schemas.data.map((s) => ({ value: schemaLabel(s), label: schemaLabel(s) }))} />
      </div>

      <fieldset className="space-y-4">
        <legend className="text-sm font-medium">Config values</legend>
        <p className="text-sm text-muted-foreground">{base ? `Starting from ${revisionLabel(base.number)}.` : "Starting from the schema's defaults."}</p>
        {keys.length === 0 ? <p className="text-sm text-muted-foreground">This schema has no keys.</p> : null}
        {keys.map((k) => (
          <ValueInput
            key={k.key}
            label={k.key}
            type={k.type}
            value={valueOf(k)}
            options={k.enum?.map((e) => fromValue(k.type, e))}
            onChange={(v) => (setEdited({ ...edited, [k.key]: v }), setErrors({ ...errors, [k.key]: "" }))}
            hint={k.description}
            error={errors[k.key] || undefined}
          />
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Feature flags</legend>
        <p className={`text-sm ${flagsValid ? "text-muted-foreground" : "text-destructive"}`}>
          {!flagsValid ? "The flags have problems; fix them on the Flags tab first." : flags.length === 0 ? "No flags." : `${flags.length === 1 ? "1 flag" : `${flags.length} flags`} from the Flags tab: ${flags.map((f) => f.key).join(", ")}.`}{" "}
          <button type="button" onClick={onEditFlags} className="cursor-pointer font-medium text-foreground underline underline-offset-2">
            Edit flags
          </button>
        </p>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Resources</legend>
        {ready.length === 0 ? (
          <p className="text-sm text-muted-foreground">No checked resources yet. Upload files on the Resources tab.</p>
        ) : (
          <ul className="space-y-3">
            {ready.map((r) => {
              const on = r.id in placed;
              const name = `${r.contentType}, ${formatBytes(Number(r.sizeBytes))}, ${shortId(r.sha256)}`;
              return (
                <li key={r.id} className="flex flex-wrap items-start gap-x-4 gap-y-2">
                  <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
                    <Checkbox
                      checked={on}
                      onCheckedChange={(c) => {
                        const next = { ...placed };
                        if (c === true) next[r.id] = "";
                        else delete next[r.id];
                        setPlaced(next);
                      }}
                    />
                    <span className="font-mono text-[13px]">{name}</span>
                  </label>
                  {on ? (
                    <TextField
                      className="w-full sm:w-72"
                      label="Path in the revision"
                      value={placed[r.id]}
                      onChange={(e) => setPlaced({ ...placed, [r.id]: e.target.value })}
                      placeholder="img/logo.png"
                      autoComplete="off"
                      spellCheck={false}
                      error={errors[`resource:${r.id}`]}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <button type="submit" className={buttonClass.primary} disabled={draft.isPending || !flagsValid}>
        {draft.isPending ? "Drafting…" : "Draft revision"}
      </button>
      {draft.isError && !refusedAtField ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(draft.error, { permission_denied: "Your role can't draft revisions." })}
        </p>
      ) : null}
    </form>
  );
}
