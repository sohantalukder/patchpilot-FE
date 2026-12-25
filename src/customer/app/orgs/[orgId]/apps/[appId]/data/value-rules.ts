import { numberText, parseExact, rawNumber } from "./exact-json";

/*
 * The data protocol's typed values (data-protocol-v1.md, Typed values) as text a person edits. The API checks the
 * same rules again; these only explain a mistake before the round trip.
 */

export const valueTypes = ["bool", "int", "double", "string", "json"] as const;
export type ValueType = (typeof valueTypes)[number];

export const typeLabel: Record<ValueType, string> = { bool: "Boolean", int: "Integer", double: "Decimal", string: "Text", json: "JSON" };

const intPattern = /^-?(0|[1-9][0-9]*)$/;
const numberPattern = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?$/;
const int64 = { min: -(2n ** 63n), max: 2n ** 63n - 1n };
const bytes = (s: string) => new TextEncoder().encode(s).length;

function depth(v: unknown): number {
  if (Array.isArray(v)) return 1 + Math.max(0, ...v.map(depth));
  if (v && typeof v === "object" && !("rawJSON" in v)) return 1 + Math.max(0, ...Object.values(v).map(depth));
  return 0;
}

/** Why `text` is not a valid value of `type`, or undefined when it is. */
export function valueError(type: ValueType, text: string): string | undefined {
  const t = text.trim();
  switch (type) {
    case "bool":
      return t === "true" || t === "false" ? undefined : "Choose true or false.";
    case "int":
      if (!intPattern.test(t)) return "Enter a whole number such as 20 or -3.";
      return BigInt(t) < int64.min || BigInt(t) > int64.max ? "A whole number fits in 64 bits (about ±9.2 × 10^18)." : undefined;
    case "double":
      if (!numberPattern.test(t)) return "Enter a number such as 0.5 or 2.";
      return Number.isFinite(Number(t)) ? undefined : "That number is too large.";
    case "string":
      return bytes(text) > 4096 ? "Text is at most 4,096 bytes." : undefined;
    case "json": {
      if (bytes(t) > 65536) return "JSON is at most 64 KiB.";
      let v: unknown;
      try {
        v = parseExact(t);
      } catch {
        return "Enter valid JSON, such as {\"a\": 1} or [1, 2].";
      }
      return depth(v) > 32 ? "JSON nests at most 32 levels deep." : undefined;
    }
  }
}

/** A valid value's text as the JSON value the API takes. Ints and doubles keep their exact digits. */
export function toValue(type: ValueType, text: string): unknown {
  const t = text.trim();
  if (type === "bool") return t === "true";
  if (type === "int" || type === "double") return rawNumber(t);
  if (type === "json") return parseExact(t);
  return text;
}

/** A value parsed with parseExact, as the text a person edits. */
export function fromValue(type: ValueType, value: unknown): string {
  if (type === "string") return typeof value === "string" ? value : "";
  return numberText(value) ?? (type === "bool" ? String(value === true) : JSON.stringify(value));
}

/** JSON text from the API (a config entry's value, a default) as the text a person edits. */
export function fromJsonText(type: ValueType, text: string): string {
  return fromValue(type, parseExact(text));
}
