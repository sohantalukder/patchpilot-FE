import { numberText, parseExact } from "./exact-json";
import { fromValue, toValue, valueError, type ValueType } from "./value-rules";

/*
 * Schema key definitions (ADR-0028 §1), mirroring internal/domain/dataschema so mistakes show at the field before
 * the API refuses them. The API stays the authority.
 */

export const keyPattern = /^[a-z][a-zA-Z0-9_.]{0,63}$/;
export const schemaNamePattern = /^[a-z0-9][a-z0-9-]{0,38}$/;
export const maxKeys = 500;

/** A key as the API stores it, values parsed with parseExact. */
export type KeyDef = { key: string; type: ValueType; default: unknown; min?: unknown; max?: unknown; enum?: unknown[]; maxLength?: number; description?: string };

/** A key as the schema editor holds it: every value as text, enum values one per line. */
export type KeyDraft = { key: string; type: ValueType; default: string; min: string; max: string; enumText: string; maxLength: string; description: string };

export const emptyKey = (): KeyDraft => ({ key: "", type: "string", default: "", min: "", max: "", enumText: "", maxLength: "", description: "" });

export const hasRange = (t: ValueType) => t === "int" || t === "double";
export const hasEnum = (t: ValueType) => t === "int" || t === "string";

const enumLines = (text: string) => text.split("\n").filter((l) => l.trim() !== "");

function compare(type: ValueType, a: unknown, b: unknown): number {
  const x = numberText(a) ?? "0";
  const y = numberText(b) ?? "0";
  if (type === "int") return BigInt(x) < BigInt(y) ? -1 : BigInt(x) > BigInt(y) ? 1 : 0;
  return Math.sign(Number(x) - Number(y));
}

const same = (type: ValueType, a: unknown, b: unknown) => (type === "int" ? compare(type, a, b) === 0 : a === b);

/** Why `text` can't be this key's value (type, range, allowed values, length), or undefined. */
export function checkValue(def: KeyDef, text: string): string | undefined {
  const typed = valueError(def.type, text);
  if (typed) return typed;
  const v = toValue(def.type, text);
  if (def.min !== undefined && compare(def.type, v, def.min) < 0) return `At least ${fromValue(def.type, def.min)}.`;
  if (def.max !== undefined && compare(def.type, v, def.max) > 0) return `At most ${fromValue(def.type, def.max)}.`;
  if (def.enum && !def.enum.some((e) => same(def.type, e, v))) return `One of: ${def.enum.map((e) => fromValue(def.type, e)).join(", ")}.`;
  if (def.maxLength && new TextEncoder().encode(text).length > def.maxLength) return `At most ${def.maxLength} bytes.`;
  return undefined;
}

/** The definition a draft describes, with only the options its type takes. Assumes keyErrors found nothing. */
export function toKeyDef(d: KeyDraft): KeyDef {
  const def: KeyDef = { key: d.key.trim(), type: d.type, default: toValue(d.type, d.default) };
  if (hasRange(d.type) && d.min.trim()) def.min = toValue(d.type, d.min);
  if (hasRange(d.type) && d.max.trim()) def.max = toValue(d.type, d.max);
  if (hasEnum(d.type) && enumLines(d.enumText).length) def.enum = enumLines(d.enumText).map((l) => toValue(d.type, d.type === "string" ? l : l.trim()));
  if (d.type === "string" && d.maxLength.trim()) def.maxLength = Number(d.maxLength);
  if (d.description.trim()) def.description = d.description.trim();
  return def;
}

/** Every problem in the drafts, keyed "<index>.<field>" (field: key, default, min, max, enumText, maxLength, description). */
export function keyErrors(drafts: KeyDraft[]): Record<string, string> {
  const errors: Record<string, string> = {};
  const seen = new Set<string>();
  drafts.forEach((d, i) => {
    const set = (field: keyof KeyDraft, message: string) => (errors[`${i}.${field}`] ??= message);
    const name = d.key.trim();
    if (!keyPattern.test(name)) set("key", "Start with a lowercase letter; then letters, digits, _ or . (64 at most).");
    else if (seen.has(name)) set("key", "Another key has this name.");
    seen.add(name);
    if (new TextEncoder().encode(d.description).length > 500) set("description", "At most 500 bytes.");
    if (hasRange(d.type)) {
      for (const f of ["min", "max"] as const) if (d[f].trim()) {
        const e = valueError(d.type, d[f]);
        if (e) set(f, e);
      }
      if (d.min.trim() && d.max.trim() && !errors[`${i}.min`] && !errors[`${i}.max`] && compare(d.type, toValue(d.type, d.min), toValue(d.type, d.max)) > 0)
        set("max", "Max is below min.");
    }
    if (hasEnum(d.type) && d.enumText.trim()) {
      const lines = enumLines(d.enumText).map((l) => (d.type === "int" ? l.trim() : l));
      const bad = lines.find((l) => valueError(d.type, l));
      if (bad !== undefined) set("enumText", `"${bad}": ${valueError(d.type, bad)}`);
      else if (lines.length > 100) set("enumText", "At most 100 allowed values.");
      else if (new Set(d.type === "int" ? lines.map((l) => BigInt(l).toString()) : lines).size !== lines.length) set("enumText", "Each allowed value once.");
    }
    const maxLength = d.maxLength.trim();
    if (d.type === "string" && maxLength && !(/^[1-9][0-9]{0,3}$/.test(maxLength) && Number(maxLength) <= 4096)) set("maxLength", "A number of bytes from 1 to 4096.");
    const optionsOk = !["min", "max", "enumText", "maxLength"].some((f) => errors[`${i}.${f}`]);
    const typed = valueError(d.type, d.default);
    if (typed) set("default", typed);
    else if (optionsOk) {
      const e = checkValue(toKeyDef(d), d.default);
      if (e) set("default", e);
    }
  });
  return errors;
}

/** The keys_json the API takes. */
export const keysJson = (drafts: KeyDraft[]) => JSON.stringify(drafts.map(toKeyDef));

/** A schema's keys_json from the API. */
export function parseKeys(text: string): KeyDef[] {
  try {
    const v = parseExact(text);
    if (!Array.isArray(v)) return [];
    return (v as KeyDef[]).map((k) => (k.maxLength === undefined ? k : { ...k, maxLength: Number(numberText(k.maxLength)) }));
  } catch {
    return [];
  }
}

/** A key's limits in words, e.g. "20 to 100", "one of a, b", "up to 40 bytes"; empty when it has none. */
export function keyLimits(def: KeyDef): string {
  const parts: string[] = [];
  const v = (x: unknown) => fromValue(def.type, x);
  if (def.min !== undefined && def.max !== undefined) parts.push(`${v(def.min)} to ${v(def.max)}`);
  else if (def.min !== undefined) parts.push(`at least ${v(def.min)}`);
  else if (def.max !== undefined) parts.push(`at most ${v(def.max)}`);
  if (def.enum) parts.push(`one of ${def.enum.map(v).join(", ")}`);
  if (def.maxLength) parts.push(`up to ${def.maxLength} bytes`);
  return parts.join("; ");
}

/** "app-config@2". */
export const schemaLabel = (s: { name: string; major: number } | undefined) => (s ? `${s.name}@${s.major}` : "");

/** Why a new schema's name or major is wrong, or undefined. */
export function schemaRefError(name: string, major: string): { name?: string; major?: string } {
  return {
    name: schemaNamePattern.test(name.trim()) ? undefined : "Lowercase letters, digits and -, starting with a letter or digit (39 at most).",
    major: /^[1-9][0-9]{0,6}$/.test(major.trim()) && Number(major) <= 1_000_000 ? undefined : "A whole number from 1 to 1,000,000.",
  };
}
