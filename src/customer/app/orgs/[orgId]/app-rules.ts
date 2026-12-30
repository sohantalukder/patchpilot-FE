import { Platform } from "@patchpilot/api/customer";

/*
 * Client-side copies of the API's app rules (ADR-0012), for early feedback
 * only; the API decides.
 */

const slugPattern = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const storeIdPattern = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)+$/;

/** A slug suggestion from a display name: lowercase, '-' between words, at most 40 characters. */
export function slugFromName(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

export function slugError(slug: string): string | undefined {
  if (!slug) return "Enter a slug.";
  if (!slugPattern.test(slug)) return "Use 3 to 40 lowercase letters, digits or '-', starting and ending with a letter or digit.";
  return undefined;
}

export function storeIdError(id: string, platform: Platform): string | undefined {
  const what = platform === Platform.IOS ? "bundle ID" : "application ID";
  if (!id.trim()) return `Enter the ${what}.`;
  if (id.length > 155 || !storeIdPattern.test(id.trim())) return `The ${what} looks like com.example.app.`;
  return undefined;
}

/** Display name of a platform. */
export function platformLabel(platform: Platform): string {
  return platform === Platform.IOS ? "iOS" : platform === Platform.ANDROID ? "Android" : "Unknown platform";
}

/** The start of a fingerprint, enough to tell runtimes apart in a table. */
export function shortFingerprint(fp: string): string {
  return fp.length > 16 ? `${fp.slice(0, 16)}…` : fp;
}

/** The CLI commands that build one platform's Hermes bundle and create an update from it, at `patchpilot bundle`'s default paths. */
export function updateCreateCommand(platform: Platform): string {
  const p = platform === Platform.IOS ? "ios" : "android";
  const out = `build/patchpilot/${p}`;
  return `patchpilot bundle --platform ${p}\npatchpilot update create --platform ${p} --bundle ${out}/bundle/${p === "ios" ? "main.jsbundle" : "index.android.bundle"} --assets ${out}/assets --key content.pem`;
}
