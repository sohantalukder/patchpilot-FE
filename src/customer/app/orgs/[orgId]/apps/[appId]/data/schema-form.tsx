"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { Label } from "@patchpilot/ui/components/label";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { listStyle } from "../../../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { refusalField } from "./data-rules";
import { emptyKey, hasEnum, hasRange, keyErrors, keysJson, maxKeys, schemaLabel, schemaRefError, type KeyDraft } from "./schema-rules";
import { ValueInput } from "./value-input";
import { typeLabel, valueTypes, type ValueType } from "./value-rules";

type Props = { orgId: string; appId: string; onDone: () => void };

/** Creates a schema major: its name, major and key definitions. Schemas never change once created. */
export function SchemaForm({ orgId, appId, onDone }: Props) {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [major, setMajor] = useState("1");
  const [keys, setKeys] = useState<KeyDraft[]>([emptyKey()]);
  const [shown, setShown] = useState(false);
  const [refused, setRefused] = useState<{ index?: number; message?: string }>({});
  const create = useMutation({
    mutationFn: () =>
      api.data.createSchema({ organizationId: orgId, appId, schema: { name: name.trim(), major: Number(major) }, keysJson: keysJson(keys) }),
  });
  useEndSessionOnUnauthenticated(create.error);

  const refErrors = schemaRefError(name, major);
  const errors = keyErrors(keys);
  const visible = (e: string | undefined) => (shown ? e : undefined);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setShown(true);
    setRefused({});
    if (refErrors.name || refErrors.major || Object.keys(errors).length || keys.length > maxKeys) return;
    try {
      await create.mutateAsync();
      void client.invalidateQueries({ queryKey: orgKeys.dataSchemas(orgId, appId) });
      onDone();
    } catch (error) {
      const at = refusalField(error, keys.map((k) => k.key.trim()));
      setRefused({ index: at.name === undefined ? undefined : keys.findIndex((k) => k.key.trim() === at.name), message: at.message });
    }
  }

  const update = (i: number, next: KeyDraft) => setKeys(keys.map((k, j) => (j === i ? next : k)));
  const formError = create.isError && refused.index === undefined ? actionErrorMessage(create.error, { permission_denied: "Your role can't create schemas." }) : undefined;

  return (
    <form onSubmit={submit} noValidate aria-label="New schema" className={`${listStyle.panel} space-y-6`}>
      <div>
        <h3 className="text-base font-semibold">New schema</h3>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
          A schema never changes once it exists. To add, remove or retype a key later, create the next major; builds keep reading the major they were made for.
        </p>
      </div>
      <div className="flex flex-wrap gap-4">
        <TextField className="w-full sm:w-72" label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="app-config" autoComplete="off" spellCheck={false} error={visible(refErrors.name)} />
        <TextField className="w-28" label="Major" value={major} onChange={(e) => setMajor(e.target.value)} inputMode="numeric" autoComplete="off" error={visible(refErrors.major)} />
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Keys</legend>
        {keys.map((k, i) => (
          <KeyRow
            key={i}
            index={i}
            draft={k}
            onChange={(next) => update(i, next)}
            onRemove={keys.length > 1 ? () => setKeys(keys.filter((_, j) => j !== i)) : undefined}
            error={(field) => (field === "key" && refused.index === i ? refused.message : visible(errors[`${i}.${field}`]))}
          />
        ))}
        <button type="button" className={buttonClass.secondary} onClick={() => setKeys([...keys, emptyKey()])} disabled={keys.length >= maxKeys}>
          <Plus aria-hidden />
          Add key
        </button>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClass.primary} disabled={create.isPending}>
          {create.isPending ? "Creating schema…" : `Create ${schemaLabel(name && major ? { name: name.trim(), major: Number(major) || 0 } : undefined) || "schema"}`}
        </button>
        <button type="button" className={buttonClass.secondary} onClick={onDone}>
          Cancel
        </button>
      </div>
      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
    </form>
  );
}

function KeyRow({ index, draft: d, onChange, onRemove, error }: { index: number; draft: KeyDraft; onChange: (d: KeyDraft) => void; onRemove?: () => void; error: (field: keyof KeyDraft) => string | undefined }) {
  const id = useId();
  const set = (patch: Partial<KeyDraft>) => onChange({ ...d, ...patch });
  const n = index + 1;
  return (
    <div role="group" aria-label={`Key ${n}`} className="rounded-lg border p-4">
      <div className="flex flex-wrap items-start gap-4">
        <TextField className="w-full sm:w-64" label={`Key ${n} name`} value={d.key} onChange={(e) => set({ key: e.target.value })} placeholder="home.title" autoComplete="off" spellCheck={false} error={error("key")} />
        <SelectField
          className="w-full sm:w-40"
          label={`Key ${n} type`}
          value={d.type}
          onValueChange={(t) => set({ type: t as ValueType, default: t === "bool" ? "false" : "", min: "", max: "", enumText: "", maxLength: "" })}
          options={valueTypes.map((t) => ({ value: t, label: typeLabel[t] }))}
        />
        <ValueInput className="w-full min-w-0 flex-1 sm:min-w-56" label={`Key ${n} default`} type={d.type} value={d.default} onChange={(v) => set({ default: v })} error={error("default")} />
        {onRemove ? (
          <button type="button" onClick={onRemove} aria-label={`Remove key ${n}`} className="mt-6 inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
            <Trash2 aria-hidden className="size-4" />
          </button>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap items-start gap-4">
        {hasRange(d.type) ? (
          <>
            <TextField className="w-36" label="Min" value={d.min} onChange={(e) => set({ min: e.target.value })} inputMode="decimal" autoComplete="off" hint="Optional" error={error("min")} />
            <TextField className="w-36" label="Max" value={d.max} onChange={(e) => set({ max: e.target.value })} inputMode="decimal" autoComplete="off" hint="Optional" error={error("max")} />
          </>
        ) : null}
        {d.type === "string" ? (
          <TextField className="w-36" label="Max length" value={d.maxLength} onChange={(e) => set({ maxLength: e.target.value })} inputMode="numeric" autoComplete="off" hint="Bytes, optional" error={error("maxLength")} />
        ) : null}
        {hasEnum(d.type) ? (
          <div className="w-full sm:w-60">
            <Label htmlFor={`${id}-enum`}>Allowed values</Label>
            <textarea
              id={`${id}-enum`}
              value={d.enumText}
              onChange={(e) => set({ enumText: e.target.value })}
              rows={2}
              spellCheck={false}
              aria-invalid={error("enumText") ? true : undefined}
              aria-describedby={`${id}-enum-note`}
              className="mt-2 block w-full rounded-md border bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
            />
            <p id={`${id}-enum-note`} className={`mt-1.5 text-sm ${error("enumText") ? "text-destructive" : "text-muted-foreground"}`}>
              {error("enumText") ?? "One per line; optional."}
            </p>
          </div>
        ) : null}
        <TextField className="w-full min-w-0 flex-1 sm:min-w-56" label="Description" value={d.description} onChange={(e) => set({ description: e.target.value })} hint="Optional" error={error("description")} />
      </div>
    </div>
  );
}
