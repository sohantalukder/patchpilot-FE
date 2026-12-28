import { siteUrl } from "./site";

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** The support form, preset to the Security topic: where reports go when no address is configured. */
export const securityFormPath = "/support?topic=security";

function siteOrigin(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const secure = url.protocol === "https:" || (url.protocol === "http:" && localHosts.has(url.hostname));
  if (!secure || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

/**
 * Where security reports go for this deployment, read at request time: `SECURITY_CONTACT` (a `mailto:` or `https:`
 * URI) when it is set and valid, otherwise the support form with the Security topic, which needs no account. The
 * origin is `PUBLIC_SITE_ORIGIN`, or the site's own address. Null only when neither origin is usable.
 */
export function securityContact(env: Record<string, string | undefined> = process.env): { contact: string; origin: string; email: boolean } | null {
  const origin = siteOrigin(env.PUBLIC_SITE_ORIGIN) ?? siteOrigin(siteUrl);
  if (!origin) return null;
  const contact = env.SECURITY_CONTACT?.trim();
  if (contact && /^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/\S+)$/.test(contact)) return { contact, origin, email: true };
  return { contact: `${origin}${securityFormPath}`, origin, email: false };
}
