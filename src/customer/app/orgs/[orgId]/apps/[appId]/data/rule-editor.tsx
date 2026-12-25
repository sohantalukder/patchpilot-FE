"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";

import { parsePercent, percentLabel } from "../deployment-rules";
import { fieldLabel, newCondition, opLabel, opsFor, type ConditionDraft, type Field, type Op, type RuleDraft } from "./flag-model";

type Props = {
  /** Where the rule is, for labels: "Rule 2 of checkout.v2". */
  name: string;
  rule: RuleDraft;
  variants: string[];
  onChange: (rule: RuleDraft) => void;
  onMove?: (by: -1 | 1) => void;
  onRemove?: () => void;
  readOnly: boolean;
  /** Errors by path inside this rule: "variant", "split", "c0.value", "c0.name", "conditions". */
  error: (path: string) => string | undefined;
};

const iconButton = "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40";
const placeholder: Record<Field, string> = { platform: "android", channel: "production", appVersion: "2.0.0", attribute: "gold" };

/** One targeting rule: conditions that must all match, then a variant or a percentage split to serve. */
export function RuleEditor({ name, rule, variants, onChange, onMove, onRemove, readOnly, error }: Props) {
  const set = (patch: Partial<RuleDraft>) => onChange({ ...rule, ...patch });
  const setCondition = (i: number, c: ConditionDraft) => set({ conditions: rule.conditions.map((x, j) => (j === i ? c : x)) });
  const total = rule.split.reduce((n, s) => {
    const p = parsePercent(s.percent);
    return "bp" in p ? n + p.bp : n;
  }, 0);
  const options = variants.map((v) => ({ value: v, label: v }));
  return (
    <div role="group" aria-label={name} className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-1">
        <h5 className="mr-auto text-sm font-semibold">{name.split(" of ")[0]}</h5>
        {readOnly ? null : (
          <>
            <button type="button" className={iconButton} aria-label={`Move ${name} up`} disabled={!onMove} onClick={() => onMove?.(-1)}>
              <ArrowUp aria-hidden className="size-4" />
            </button>
            <button type="button" className={iconButton} aria-label={`Move ${name} down`} disabled={!onMove} onClick={() => onMove?.(1)}>
              <ArrowDown aria-hidden className="size-4" />
            </button>
            <button type="button" className={iconButton} aria-label={`Remove ${name}`} onClick={onRemove}>
              <Trash2 aria-hidden className="size-4" />
            </button>
          </>
        )}
      </div>

      <p className="mt-2 text-sm text-muted-foreground">{rule.conditions.length === 0 ? "Matches every device." : "When all of these match:"}</p>
      <ul className="mt-2 space-y-3">
        {rule.conditions.map((c, i) => (
          <li key={i} role="group" aria-label={`Condition ${i + 1}`} className="flex flex-wrap items-start gap-3">
            <SelectField
              className="w-full sm:w-40"
              label="Field"
              value={c.field}
              onValueChange={(f) => setCondition(i, { field: f as Field, op: opsFor[f as Field][0]!, name: "", value: "" })}
              options={(Object.keys(fieldLabel) as Field[]).map((f) => ({ value: f, label: fieldLabel[f] }))}
            />
            {c.field === "attribute" ? (
              <TextField className="w-full sm:w-36" label="Name" placeholder="tier" value={c.name} onChange={(e) => setCondition(i, { ...c, name: e.target.value })} autoComplete="off" spellCheck={false} error={error(`c${i}.name`)} />
            ) : null}
            <SelectField
              className="w-full sm:w-36"
              label="Operator"
              value={c.op}
              onValueChange={(op) => setCondition(i, { ...c, op: op as Op })}
              options={opsFor[c.field].map((op) => ({ value: op, label: opLabel[op] }))}
            />
            <TextField
              className="w-full sm:w-64"
              label={c.op === "in" ? "Values" : "Value"}
              placeholder={c.op === "in" ? `${placeholder[c.field]}, …` : placeholder[c.field]}
              value={c.value}
              onChange={(e) => setCondition(i, { ...c, value: e.target.value })}
              autoComplete="off"
              spellCheck={false}
              hint={c.op === "in" ? "Separate values with commas." : undefined}
              error={error(`c${i}.value`)}
            />
            {readOnly ? null : (
              <button type="button" className={`mt-6 ${iconButton}`} aria-label={`Remove condition ${i + 1} of ${name}`} onClick={() => set({ conditions: rule.conditions.filter((_, j) => j !== i) })}>
                <X aria-hidden className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {error("conditions") ? <p className="mt-2 text-sm text-destructive">{error("conditions")}</p> : null}
      {readOnly || rule.conditions.length >= 10 ? null : (
        <button type="button" className={`mt-3 ${buttonClass.secondary}`} onClick={() => set({ conditions: [...rule.conditions, newCondition()] })}>
          <Plus aria-hidden />
          Add condition
        </button>
      )}

      <div className="mt-4 border-t pt-4">
        <SelectField
          className="w-full sm:w-56"
          label="Serve"
          value={rule.serve}
          onValueChange={(serve) =>
            set(serve === "split" && rule.split.length === 0 ? { serve: "split", split: variants.slice(0, 2).map((v, _, all) => ({ variant: v, percent: all.length === 1 ? "100" : "50" })) } : { serve: serve as RuleDraft["serve"] })
          }
          options={[
            { value: "variant", label: "One variant" },
            { value: "split", label: "A percentage split" },
          ]}
        />
        {rule.serve === "variant" ? (
          <div className="mt-3">
            <SelectField className="w-full sm:w-56" label="Variant" value={rule.variant} onValueChange={(variant) => set({ variant })} options={options} />
            {error("variant") ? <p className="mt-1.5 text-sm text-destructive">{error("variant")}</p> : null}
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {rule.split.map((s, i) => (
              <div key={i} className="flex flex-wrap items-end gap-3">
                <SelectField
                  className="w-40"
                  label={`Part ${i + 1} variant`}
                  value={s.variant}
                  onValueChange={(variant) => set({ split: rule.split.map((x, j) => (j === i ? { ...x, variant } : x)) })}
                  options={options}
                />
                <TextField className="w-28" label={`Part ${i + 1} percent`} value={s.percent} inputMode="decimal" autoComplete="off" onChange={(e) => set({ split: rule.split.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)) })} />
                {readOnly ? null : (
                  <button type="button" className={iconButton} aria-label={`Remove part ${i + 1} of ${name}`} onClick={() => set({ split: rule.split.filter((_, j) => j !== i) })}>
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </div>
            ))}
            <p className={`text-sm ${error("split") ? "text-destructive" : "text-muted-foreground"}`} aria-live="polite">
              {error("split") ?? `Adds up to ${percentLabel(total)}. Each installation stays in its part while the split is unchanged.`}
            </p>
            {readOnly || rule.split.length >= 20 ? null : (
              <button type="button" className={buttonClass.secondary} onClick={() => set({ split: [...rule.split, { variant: variants[0] ?? "", percent: "" }] })}>
                <Plus aria-hidden />
                Add part
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
