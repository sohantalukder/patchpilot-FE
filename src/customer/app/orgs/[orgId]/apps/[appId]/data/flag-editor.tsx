"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { Plus, Trash2, X } from "lucide-react";

import { listStyle } from "../../../../../list-styles";
import { newFlag, newRule, type FlagDraft } from "./flag-model";
import { RuleEditor } from "./rule-editor";
import { ValueInput } from "./value-input";
import { typeLabel, valueTypes, type ValueType } from "./value-rules";

type Props = {
  flags: FlagDraft[];
  onChange: (flags: FlagDraft[]) => void;
  /** From flagErrors, keyed by path. */
  errors: Record<string, string>;
  readOnly: boolean;
};

const blank: Record<ValueType, string> = { bool: "false", int: "0", double: "0", string: "", json: "null" };

/** Edits the feature flags of the next draft: variants, a default and ordered targeting rules. */
export function FlagEditor({ flags, onChange, errors, readOnly }: Props) {
  const update = (i: number, f: FlagDraft) => onChange(flags.map((x, j) => (j === i ? f : x)));
  return (
    <div className="space-y-6">
      {flags.length === 0 ? (
        <EmptyState title="No flags yet.">
          A flag serves one of its variants to each device, picked on the device by rules you set here. {readOnly ? "" : "Add one to start."}
        </EmptyState>
      ) : (
        flags.map((f, i) => <FlagCard key={i} index={i} flag={f} onChange={(next) => update(i, next)} onRemove={() => onChange(flags.filter((_, j) => j !== i))} errors={errors} readOnly={readOnly} />)
      )}
      {readOnly || flags.length >= 200 ? null : (
        <button type="button" className={buttonClass.secondary} onClick={() => onChange([...flags, newFlag()])}>
          <Plus aria-hidden />
          Add flag
        </button>
      )}
    </div>
  );
}

function FlagCard({ index: i, flag: f, onChange, onRemove, errors, readOnly }: { index: number; flag: FlagDraft; onChange: (f: FlagDraft) => void; onRemove: () => void; errors: Record<string, string>; readOnly: boolean }) {
  const set = (patch: Partial<FlagDraft>) => onChange({ ...f, ...patch });
  const name = f.key || `Flag ${i + 1}`;
  const names = f.variants.map((v) => v.name).filter(Boolean);
  const err = (path: string) => errors[`${i}.${path}`];
  return (
    <fieldset disabled={readOnly} aria-label={name} className={`${listStyle.panel} min-w-0 space-y-5`}>
      <div className="flex flex-wrap items-start gap-4">
        <TextField className="w-full sm:w-64" label="Flag key" value={f.key} onChange={(e) => set({ key: e.target.value })} placeholder="checkout.v2" autoComplete="off" spellCheck={false} error={err("key")} />
        <SelectField
          className="w-full sm:w-40"
          label="Value type"
          value={f.type}
          onValueChange={(t) => set({ type: t as ValueType, variants: f.variants.map((v) => ({ ...v, value: blank[t as ValueType] })) })}
          options={valueTypes.map((t) => ({ value: t, label: typeLabel[t] }))}
        />
        <div className="w-full sm:w-48">
          <SelectField label="Default variant" value={names.includes(f.default) ? f.default : ""} onValueChange={(d) => set({ default: d })} options={names.map((n) => ({ value: n, label: n }))} hint="Served when no rule matches." />
          {err("default") ? <p className="mt-1.5 text-sm text-destructive">{err("default")}</p> : null}
        </div>
        {readOnly ? null : (
          <button type="button" onClick={onRemove} className={`${buttonClass.danger} sm:mt-6 sm:ml-auto`}>
            <Trash2 aria-hidden />
            Remove flag
          </button>
        )}
      </div>

      <div>
        <h4 className="text-sm font-semibold">Variants</h4>
        <ul className="mt-2 space-y-3">
          {f.variants.map((v, j) => (
            <li key={j} role="group" aria-label={`Variant ${j + 1}`} className="flex flex-wrap items-start gap-3">
              <TextField className="w-full sm:w-40" label="Name" value={v.name} onChange={(e) => set({ variants: f.variants.map((x, k) => (k === j ? { ...x, name: e.target.value } : x)) })} autoComplete="off" spellCheck={false} error={err(`v${j}.name`)} />
              <ValueInput className={`w-full ${f.type === "json" ? "sm:w-[28rem]" : "sm:w-72"}`} label="Value" type={f.type} value={v.value} onChange={(value) => set({ variants: f.variants.map((x, k) => (k === j ? { ...x, value } : x)) })} error={err(`v${j}.value`)} />
              {readOnly || f.variants.length <= 1 ? null : (
                <button
                  type="button"
                  aria-label={`Remove variant ${v.name || j + 1}`}
                  onClick={() => set({ variants: f.variants.filter((_, k) => k !== j) })}
                  className="mt-6 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X aria-hidden className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {err("variants") ? <p className="mt-2 text-sm text-destructive">{err("variants")}</p> : null}
        {readOnly || f.variants.length >= 20 ? null : (
          <button type="button" className={`mt-3 ${buttonClass.secondary}`} onClick={() => set({ variants: [...f.variants, { name: "", value: blank[f.type] }] })}>
            <Plus aria-hidden />
            Add variant
          </button>
        )}
      </div>

      <div>
        <h4 className="text-sm font-semibold">Rules</h4>
        <p className="mt-1 text-sm text-muted-foreground">Checked in order on the device. The first rule that matches decides; if none does, it serves {f.default || "the default"}.</p>
        <div className="mt-3 space-y-3">
          {f.rules.map((r, k) => (
            <RuleEditor
              key={k}
              name={`Rule ${k + 1} of ${name}`}
              rule={r}
              variants={names}
              readOnly={readOnly}
              onChange={(rule) => set({ rules: f.rules.map((x, m) => (m === k ? rule : x)) })}
              onRemove={() => set({ rules: f.rules.filter((_, m) => m !== k) })}
              onMove={
                f.rules.length > 1
                  ? (by) => {
                      const to = k + by;
                      if (to < 0 || to >= f.rules.length) return;
                      const rules = [...f.rules];
                      [rules[k], rules[to]] = [rules[to]!, rules[k]!];
                      set({ rules });
                    }
                  : undefined
              }
              error={(path) => err(`r${k}.${path}`)}
            />
          ))}
        </div>
        {err("rules") ? <p className="mt-2 text-sm text-destructive">{err("rules")}</p> : null}
        {readOnly || f.rules.length >= 20 ? null : (
          <button type="button" className={`mt-3 ${buttonClass.secondary}`} onClick={() => set({ rules: [...f.rules, newRule(names[0] ?? "")] })}>
            <Plus aria-hidden />
            Add rule
          </button>
        )}
      </div>
    </fieldset>
  );
}
