import { UpdateStatus } from "@patchpilot/api/customer";

/** Draft or signed, as a badge with a text label (never color alone). */
export function UpdateStatusBadge({ status }: { status: UpdateStatus }) {
  const signed = status === UpdateStatus.SIGNED;
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${signed ? "border-success text-success" : "border-border text-muted-foreground"}`}
    >
      {signed ? "Signed" : "Draft"}
    </span>
  );
}

/** The start of an ID or digest, enough to tell rows apart. */
export function shortId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 12)}…` : id;
}
