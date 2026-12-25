/*
 * Config and flag values are JSON text whose ints run to 2^63-1, past what a JS number holds. Parsing keeps each
 * number as its source text (JSON.parse's reviver context with JSON.rawJSON, ES2025) and JSON.stringify writes it
 * back byte for byte, so a value survives the round trip through the editor.
 */

type RawJSON = { readonly rawJSON: string };
const json = JSON as JSON & { rawJSON(text: string): RawJSON; isRawJSON(value: unknown): value is RawJSON };

/** JSON.parse, with every number kept as its exact source text. */
export function parseExact(text: string): unknown {
  return JSON.parse(text, (_key, value: unknown, context?: { source?: string }) =>
    typeof value === "number" ? json.rawJSON(context?.source ?? String(value)) : value,
  );
}

/** A number written as this exact text by JSON.stringify. The text must be a JSON number. */
export const rawNumber = (text: string): RawJSON => json.rawJSON(text);

/** The source text of a number parsed by parseExact, or undefined for anything else. */
export function numberText(value: unknown): string | undefined {
  return json.isRawJSON(value) ? value.rawJSON : undefined;
}
