import { parsePercent, percentLabel } from "../deployment-rules";
import { parseExact } from "./exact-json";
import type { Flag } from "./flag-eval";
import { fromValue, toValue, valueError, type ValueType } from "./value-rules";

/*
 * Feature flags as the editor holds them (all text) and as the data protocol writes them (data-protocol-v1.md,
 * Flags and Conditions). The API runs the protocol parser over the draft again.
 */

export type Field = "platform" | "channel" | "appVersion" | "attribute";
export type Op = "eq" | "in" | "gte" | "lt";
/** One condition; for `in`, `value` lists the values separated by commas. */
export type ConditionDraft = { field: Field; op: Op; name: string; value: string };
export type RuleDraft = { conditions: ConditionDraft[]; serve: "variant" | "split"; variant: string; split: { variant: string; percent: string }[] };
export type FlagDraft = { key: string; type: ValueType; variants: { name: string; value: string }[]; default: string; seed: string; rules: RuleDraft[] };

export const opsFor: Record<Field, Op[]> = { platform: ["eq", "in"], channel: ["eq", "in"], appVersion: ["gte", "lt"], attribute: ["eq", "in"] };
export const fieldLabel: Record<Field, string> = { platform: "Platform", channel: "Channel", appVersion: "App version", attribute: "Attribute" };
export const opLabel: Record<Op, string> = { eq: "is", in: "is one of", gte: "is at least", lt: "is below" };

const flagKeyPattern = /^[a-z][a-zA-Z0-9_.]{0,63}$/;
const variantPattern = /^[a-z][a-zA-Z0-9_-]{0,31}$/;
const attributePattern = /^[a-z][a-zA-Z0-9_]{0,31}$/;
const channelPattern = /^[a-z0-9][a-z0-9-]{0,38}$/;
const versionPattern = /^(0|[1-9][0-9]{0,8})(\.(0|[1-9][0-9]{0,8})){0,2}$/;

/** A fresh split seed: 22 random URL-safe characters (the protocol takes 16 to 128 of [A-Za-z0-9_-]). */
export function newSeed(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const newFlag = (): FlagDraft => ({
  key: "",
  type: "bool",
  variants: [
    { name: "on", value: "true" },
    { name: "off", value: "false" },
  ],
  default: "off",
  seed: newSeed(),
  rules: [],
});

export const newCondition = (): ConditionDraft => ({ field: "platform", op: "eq", name: "", value: "android" });
export const newRule = (variant: string): RuleDraft => ({ conditions: [newCondition()], serve: "variant", variant, split: [] });

// shortcut: `in` values are split on commas, so an attribute value can't contain one; add a list editor if that's needed.
const listOf = (text: string) => text.split(",").map((v) => v.trim()).filter(Boolean);

/** Every problem in the drafts, keyed by path: "0.key", "0.v1.value", "0.r2.c0.value", "0.r2.split", "0.default". */
export function flagErrors(flags: FlagDraft[]): Record<string, string> {
  const errors: Record<string, string> = {};
  const set = (path: string, message: string) => (errors[path] ??= message);
  if (flags.length > 200) set("flags", "A revision has at most 200 flags.");
  const keys = new Set<string>();
  flags.forEach((f, i) => {
    if (!flagKeyPattern.test(f.key)) set(`${i}.key`, "Start with a lowercase letter; then letters, digits, _ or . (64 at most).");
    else if (keys.has(f.key)) set(`${i}.key`, "Another flag has this key.");
    keys.add(f.key);
    const names = new Set<string>();
    if (f.variants.length < 1 || f.variants.length > 20) set(`${i}.variants`, "A flag has 1 to 20 variants.");
    f.variants.forEach((v, j) => {
      if (!variantPattern.test(v.name)) set(`${i}.v${j}.name`, "Start with a lowercase letter; then letters, digits, _ or - (32 at most).");
      else if (names.has(v.name)) set(`${i}.v${j}.name`, "Another variant has this name.");
      names.add(v.name);
      const e = valueError(f.type, v.value);
      if (e) set(`${i}.v${j}.value`, e);
    });
    if (!names.has(f.default)) set(`${i}.default`, "Choose one of the variants.");
    if (f.rules.length > 20) set(`${i}.rules`, "A flag has at most 20 rules.");
    f.rules.forEach((r, k) => {
      const at = `${i}.r${k}`;
      if (r.conditions.length > 10) set(`${at}.conditions`, "A rule has at most 10 conditions.");
      r.conditions.forEach((c, m) => {
        const cat = `${at}.c${m}`;
        if (c.field === "attribute" && !attributePattern.test(c.name)) set(`${cat}.name`, "Start with a lowercase letter; then letters, digits or _ (32 at most).");
        const values = c.op === "in" ? listOf(c.value) : [c.value.trim()];
        if (c.op === "in" && (values.length < 1 || values.length > 50)) set(`${cat}.value`, "List 1 to 50 values, separated by commas.");
        else if (c.op === "in" && new Set(values).size !== values.length) set(`${cat}.value`, "List each value once.");
        const bad = values.find((v) => {
          if (c.field === "platform") return v !== "android" && v !== "ios";
          if (c.field === "channel") return !channelPattern.test(v);
          if (c.field === "appVersion") return !versionPattern.test(v);
          return new TextEncoder().encode(v).length > 256;
        });
        if (bad !== undefined) {
          const why = { platform: "Use android or ios.", channel: "A channel name: lowercase letters, digits and -.", appVersion: "A version like 2, 2.1 or 2.1.0.", attribute: "At most 256 bytes." };
          set(`${cat}.value`, why[c.field]);
        }
      });
      if (r.serve === "variant") {
        if (!names.has(r.variant)) set(`${at}.variant`, "Choose one of the variants.");
        return;
      }
      if (r.split.length < 1 || r.split.length > 20) return void set(`${at}.split`, "A split has 1 to 20 parts.");
      let total = 0;
      const used = new Set<string>();
      for (const s of r.split) {
        if (!names.has(s.variant)) return void set(`${at}.split`, "Every part needs one of the variants.");
        if (used.has(s.variant)) return void set(`${at}.split`, "Each variant once per split.");
        used.add(s.variant);
        const p = parsePercent(s.percent);
        if ("error" in p) return void set(`${at}.split`, p.error);
        total += p.bp;
      }
      if (total !== 10000) set(`${at}.split`, `The parts add up to ${percentLabel(total)}; they must add up to 100%.`);
    });
  });
  return errors;
}

/** The flags_json the API takes. Assumes flagErrors found nothing. */
export function flagsJson(flags: FlagDraft[]): string {
  const out = flags.map((f) => ({
    key: f.key,
    variants: Object.fromEntries(f.variants.map((v) => [v.name, { type: f.type, value: toValue(f.type, v.value) }])),
    default: f.default,
    seed: f.seed,
    rules: f.rules.map((r) => ({
      conditions: r.conditions.map((c) => ({
        field: c.field,
        ...(c.field === "attribute" ? { name: c.name } : {}),
        op: c.op,
        ...(c.op === "in" ? { values: listOf(c.value) } : { value: c.value.trim() }),
      })),
      ...(r.serve === "variant"
        ? { variant: r.variant }
        : { split: r.split.map((s) => ({ variant: s.variant, basisPoints: (parsePercent(s.percent) as { bp: number }).bp })) }),
    })),
  }));
  return JSON.stringify(out);
}

/** A revision's flags_json as drafts to edit. Unreadable text gives no flags. */
export function flagDrafts(text: string): FlagDraft[] {
  let flags: (Omit<Flag, "variants" | "rules"> & { variants: Record<string, { type: ValueType; value: unknown }>; rules: Flag["rules"] })[];
  try {
    flags = text.trim() ? (parseExact(text) as typeof flags) : [];
  } catch {
    return [];
  }
  const n = (v: unknown) => Number((v as { rawJSON?: string }).rawJSON ?? v);
  return flags.map((f) => {
    const type = Object.values(f.variants)[0]?.type ?? "bool";
    return {
      key: f.key,
      type,
      variants: Object.entries(f.variants).map(([name, v]) => ({ name, value: fromValue(type, v.value) })),
      default: f.default,
      seed: f.seed,
      rules: f.rules.map((r) => ({
        conditions: r.conditions.map((c) => ({
          field: c.field as Field,
          op: c.op as Op,
          name: c.name ?? "",
          value: c.values ? c.values.join(", ") : (c.value ?? ""),
        })),
        serve: r.split ? "split" : "variant",
        variant: r.variant ?? "",
        split: (r.split ?? []).map((s) => ({ variant: s.variant, percent: String(n(s.basisPoints) / 100) })),
      })),
    };
  });
}
