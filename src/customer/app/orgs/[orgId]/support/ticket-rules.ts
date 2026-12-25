/** What a ticket accepts (ADR-0023); the API checks the same rules and the worker checks the bytes. */
export const maxFiles = 5;
export const maxFileBytes = 10 * 1024 * 1024;
export const maxBody = 10000;

const types: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  txt: "text/plain",
  log: "text/plain",
  json: "application/json",
  zip: "application/zip",
};

/** For the file input's accept attribute. */
export const accept = Object.keys(types)
  .map((e) => `.${e}`)
  .join(",");

export const fileHint = "PNG, JPEG, WebP, PDF, text or log, JSON or ZIP; up to 10 MB each, 5 per message.";

/** The content type the API expects for a file name, or undefined when the type isn't accepted. */
export function contentTypeOf(name: string): string | undefined {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? types[name.slice(dot + 1).toLowerCase()] : undefined;
}

/** Splits a pick into files to keep and the reason any were refused, given how many are already chosen. */
export function checkPick(chosen: number, picked: File[]): { keep: File[]; error?: string } {
  const keep: File[] = [];
  const refused: string[] = [];
  for (const f of picked) {
    if (!contentTypeOf(f.name)) refused.push(`${f.name} isn't a type we accept`);
    else if (f.size === 0 || f.size > maxFileBytes) refused.push(`${f.name} is ${f.size === 0 ? "empty" : "over 10 MB"}`);
    else if (chosen + keep.length >= maxFiles) refused.push(`at most ${maxFiles} files per message`);
    else keep.push(f);
  }
  return { keep, error: refused.length ? `Not added: ${[...new Set(refused)].join("; ")}.` : undefined };
}

export const statusLabel: Record<string, string> = {
  open: "Open",
  waiting_on_support: "Waiting on support",
  waiting_on_customer: "Waiting on you",
  resolved: "Resolved",
};

export function statusVariant(status: string): "warning" | "success" | "secondary" {
  if (status === "waiting_on_customer") return "warning";
  if (status === "resolved") return "success";
  return "secondary";
}
