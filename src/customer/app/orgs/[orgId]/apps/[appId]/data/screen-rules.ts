/**
 * A signed UI screen in ui-v1's resolved form (ADR-0035), as GetRevision returns it: every prop filled in, texts as
 * plain strings, an image's file set to its resource path, openUrl holding the URL. The server checked it with the
 * reference parser; this only reads it for the preview.
 */
export type ScreenAction = { navigate: string } | { openUrl: string } | { call: string; args: Record<string, string | number | boolean> };

export type ScreenNode =
  | { type: "text"; props: { value: string; style: string; tone: string }; action?: ScreenAction }
  | { type: "image"; props: { file: string; alt: string; width?: number; height?: number }; action?: ScreenAction }
  | { type: "button"; props: { label: string; style: string }; action: ScreenAction }
  | { type: "column" | "row"; props: { gap: number; padding: number; align: string }; children: ScreenNode[] }
  | { type: "stack"; props: { padding: number }; children: ScreenNode[] }
  | { type: "card"; props: { padding: number }; action?: ScreenAction; children: ScreenNode[] }
  | { type: "list"; props: { gap: number }; children: ScreenNode[] }
  | { type: "spacer"; props: { size: number } }
  | { type: "divider"; props: Record<string, never> }
  | { type: "custom"; props: { name: string; args: Record<string, string | number | boolean> }; action?: ScreenAction };

export interface ResolvedScreen {
  screen: string;
  catalog: number;
  root: ScreenNode;
}

/** The resolved JSON, or undefined when it doesn't read as one (the preview then shows nothing). */
export function readScreen(json: string): ResolvedScreen | undefined {
  try {
    const s = JSON.parse(json) as ResolvedScreen;
    return typeof s.screen === "string" && typeof s.root?.type === "string" ? s : undefined;
  } catch {
    return undefined;
  }
}

/** What a tap does, in words, for the preview's labels. */
export function describeAction(a: ScreenAction): string {
  if ("navigate" in a) return `Goes to ${a.navigate}`;
  if ("openUrl" in a) return `Opens ${a.openUrl}`;
  const args = Object.entries(a.args);
  return `Calls ${a.call}${args.length ? `(${args.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")})` : "()"}`;
}

/** The custom components a screen needs; the app must register each one or devices show its built-in screen. */
export function customNames(n: ScreenNode): string[] {
  if (n.type === "custom") return [n.props.name];
  if ("children" in n) return [...new Set(n.children.flatMap(customNames))];
  return [];
}

/** A failure from the API, "class: reason", split for display. */
export function splitFailure(failure: string): { kind: string; reason: string } {
  const i = failure.indexOf(": ");
  return i < 0 ? { kind: failure, reason: "" } : { kind: failure.slice(0, i), reason: failure.slice(i + 2) };
}
