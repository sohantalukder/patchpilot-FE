const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Where security reports go for this deployment, read from `SECURITY_CONTACT` (a `mailto:` or `https:` URI) and
 * `PUBLIC_SITE_ORIGIN` (this site's https origin) at request time. Null unless both are set and valid, so the site
 * never publishes a made-up address.
 */
export function securityContact(env: Record<string, string | undefined> = process.env): { contact: string; origin: string } | null {
  const contact = env.SECURITY_CONTACT?.trim();
  const rawOrigin = env.PUBLIC_SITE_ORIGIN?.trim();
  if (!contact || !rawOrigin || !/^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/\S+)$/.test(contact)) return null;
  let url: URL;
  try {
    url = new URL(rawOrigin);
  } catch {
    return null;
  }
  const secure = url.protocol === "https:" || (url.protocol === "http:" && localHosts.has(url.hostname));
  if (!secure || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return { contact, origin: url.origin };
}
