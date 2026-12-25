/**
 * The public site has no API proxy, so its error reports come here and are forwarded server-side to customer-api's
 * `POST /v1/client-errors` (ADR-0022 §6). Only the report's own fields pass, as a "web" browser report; nothing is
 * forwarded when CUSTOMER_API_ORIGIN isn't set.
 */
export async function POST(request: Request): Promise<Response> {
  const origin = process.env.CUSTOMER_API_ORIGIN;
  const raw = await request.text();
  if (!origin || raw.length > 32 * 1024) return new Response(null, { status: origin ? 413 : 204 });
  let report: Record<string, unknown>;
  try {
    report = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  const pick = (k: string) => (typeof report[k] === "string" ? (report[k] as string) : undefined);
  const body = { app: "web", source: "browser", message: pick("message"), stack: pick("stack"), url: pick("url"), release: pick("release") };
  try {
    const res = await fetch(`${origin}/v1/client-errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": request.headers.get("User-Agent") ?? "" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2000),
    });
    return new Response(null, { status: res.status === 202 ? 202 : 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
