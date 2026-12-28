import { securityContact } from "../../security-contact";

/** Read the contact at request time: the image is built once and configured per deployment. */
export const dynamic = "force-dynamic";

/** RFC 9116 asks for less than a year ahead. Review the file and move this date before it passes. */
const expires = "2027-12-27T23:59:59.000Z";

/** RFC 9116 security.txt: the configured address, or the support form with the Security topic. 404 only without a usable origin. */
export function GET(): Response {
  const c = securityContact();
  if (!c) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const body = [
    `Contact: ${c.contact}`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${c.origin}/.well-known/security.txt`,
    `Policy: ${c.origin}/docs/security`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
