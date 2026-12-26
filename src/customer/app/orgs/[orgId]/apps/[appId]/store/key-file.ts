import { Platform } from "@patchpilot/api/customer";

/** Real key files are about 2.4 KB; the CLI and the API refuse anything over 8 KiB. */
const maxKeyFile = 8 << 10;

/**
 * An early check of a picked store key file, so an obvious mistake is caught before upload. The API checks the key
 * itself. The error never quotes the file's contents.
 */
export function keyFileError(platform: Platform, name: string | undefined, bytes: Uint8Array | undefined): string | undefined {
  const ios = platform === Platform.IOS;
  if (!name || !bytes) return ios ? "Choose the .p8 file." : "Choose the service account's JSON key file.";
  if (bytes.length === 0 || bytes.length > maxKeyFile) return "That file isn't a store key: key files are under 8 KB.";
  const text = new TextDecoder().decode(bytes);
  if (ios) return text.includes("-----BEGIN PRIVATE KEY-----") ? undefined : "That isn't a .p8 key: it should start with BEGIN PRIVATE KEY.";
  try {
    const json: unknown = JSON.parse(text);
    if (json && typeof json === "object" && (json as { type?: unknown }).type === "service_account") return undefined;
  } catch {
    // Not JSON; answered below.
  }
  return "That isn't a service account key: Play needs the JSON file with type service_account.";
}
