import type { SourceContext } from "@patchpilot/api/customer";

/** A bundle's SHA-256 shortened to its first 12 characters, e.g. "3f9a1c0b7d2e…"; empty stays empty. */
export function shortBundle(sha256: string): string {
  return sha256.length > 12 ? `${sha256.slice(0, 12)}…` : sha256;
}

/** A symbol file's kind in words, and what its debug ID names. */
export function symbolKind(kind: string): { label: string; id: string } {
  switch (kind) {
    case "r8_mapping":
      return { label: "R8 mapping", id: "app build" };
    case "native_lines":
      return { label: "Native lines", id: "build" };
    case "dart_obfuscation":
      return { label: "Dart obfuscation map", id: "build" };
    default:
      return { label: "Source map", id: "bundle" };
  }
}

/** The CLI command that uploads a store build's source map (docs/sdk/symbols.md). */
export function uploadMapCommand(platform: string): string {
  return `patchpilot symbols upload --platform ${platform} --bundle <path to the built bundle> --map <path to its map>`;
}

/** One line of the docs' answer to "do I have to upload anything?", shown next to every upload command. */
export const otaMapsNote =
  "OTA updates made with patchpilot bundle and patchpilot update create upload their map automatically. Store builds upload theirs with the Gradle task or Xcode build phase in the source map docs.";

/** A source map's status in words, with its badge tone. A rejected map is an error; processing is neutral. */
export function mapStatus(status: string): { label: string; tone: "success" | "neutral" | "danger" | "warning" } {
  if (status === "ready") return { label: "Ready", tone: "success" };
  if (status === "rejected") return { label: "Rejected", tone: "danger" };
  if (status === "expired") return { label: "Expired", tone: "warning" };
  if (status === "processing") return { label: "Processing", tone: "neutral" };
  return { label: "Not uploaded", tone: "warning" };
}

/** A frame's source excerpt as numbered rows; the frame's own line is marked. Numbers are left out when the line is unknown. */
export function excerptRows(context: SourceContext, line: bigint): { number?: number; text: string; here: boolean }[] {
  const first = Number(line) - context.pre.length;
  const rows = [...context.pre.map((text) => ({ text, here: false })), { text: context.line, here: true }, ...context.post.map((text) => ({ text, here: false }))];
  return rows.map((r, i) => ({ ...r, number: line > 0n ? first + i : undefined }));
}
