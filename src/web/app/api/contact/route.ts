/** The contact form's own size limit, matching customer-api's (ADR-0033). */
const maxBody = 16 * 1024;

const problem = (status: number, code: string, detail: string) => Response.json({ code, detail }, { status, headers: { "Content-Type": "application/problem+json" } });

/**
 * The contact form posts here; the body is forwarded as is to customer-api's `POST /v1/contact`, which validates it,
 * checks the browser's Origin and rate limits by client address. X-Forwarded-For is passed along, and customer-api
 * believes it only when this server's address is in its TRUSTED_PROXIES (the edge network in the deploy unit).
 * Without CUSTOMER_API_ORIGIN the form is off (503).
 */
export async function POST(request: Request): Promise<Response> {
  const origin = process.env.CUSTOMER_API_ORIGIN;
  if (!origin) return problem(503, "unavailable", "The contact form is switched off on this site.");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > maxBody) return problem(413, "too_large", "The form is over 16 KiB.");
  try {
    JSON.parse(raw);
  } catch {
    return problem(400, "invalid_body", "The form isn't valid JSON.");
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  for (const name of ["Origin", "X-Forwarded-For", "User-Agent"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  try {
    const res = await fetch(`${origin}/v1/contact`, { method: "POST", headers, body: raw, signal: AbortSignal.timeout(5000) });
    const out = new Headers({ "Content-Type": res.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" });
    const retry = res.headers.get("Retry-After");
    if (retry) out.set("Retry-After", retry);
    return new Response(await res.text(), { status: res.status, headers: out });
  } catch {
    return problem(502, "unavailable", "The contact form couldn't reach PatchPilot. Try again in a few minutes.");
  }
}
