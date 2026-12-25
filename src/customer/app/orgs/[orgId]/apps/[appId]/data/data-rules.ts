import { DataRevisionStatus, Role, type DataRevision } from "@patchpilot/api/customer";
import { problemOf } from "@patchpilot/api/errors";

import { schemaLabel } from "./schema-rules";

/** The Data page's tabs, in order; `?tab=` picks one. */
export const dataTabs = [
  { id: "config", label: "Config" },
  { id: "flags", label: "Flags" },
  { id: "resources", label: "Resources" },
  { id: "revisions", label: "Revisions" },
] as const;
export type DataTab = (typeof dataTabs)[number]["id"];

/** Owners, admins and developers edit data (data.write); every member reads it. The API enforces this. */
export function canWriteData(role: Role): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.DEVELOPER;
}

/** How people name a revision. */
export const revisionLabel = (n: number) => `Revision #${n}`;

export const isDraft = (r: DataRevision) => r.status !== DataRevisionStatus.SIGNED;

/** The CLI command that signs a draft with the customer's content key (internal/cli dataUsage). */
export const signCommand = (n: number) => `patchpilot data sign ${n} --key <content key>`;

/** The CLI command that asks to deploy a signed revision (internal/cli deployUsage). */
export const deployCommand = (r: DataRevision) =>
  `patchpilot deploy create --track data --revision ${r.number} --schema ${schemaLabel(r.schema)} --channel <channel> --max-percent <percent>`;

/** The resource states the API reports, in words. */
export const resourceState: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" | "info" }> = {
  awaiting_upload: { label: "Pending upload", variant: "warning" },
  verifying: { label: "Checking", variant: "info" },
  verified: { label: "Ready", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  expired: { label: "Expired", variant: "neutral" },
};

/**
 * Where a refusal belongs: the API names a key first ("maxItems: below the minimum 3", `key "x": ...`,
 * `"x" is not a key of this schema`). Returns the key it names among `names`, if any, and the reason to show.
 */
export function refusalField(error: unknown, names: string[]): { name?: string; message?: string } {
  const detail = problemOf(error)?.detail?.replace(/^invalid argument: /i, "");
  if (!detail) return {};
  for (const name of names) {
    for (const prefix of [`${name}: `, `key "${name}": `]) if (detail.startsWith(prefix)) return { name, message: sentence(detail.slice(prefix.length)) };
    if (detail.startsWith(`"${name}" `)) return { name, message: sentence(detail) };
  }
  return { message: sentence(detail) };
}

const sentence = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? "" : "."}`;
