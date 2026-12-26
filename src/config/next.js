// @ts-check
// Shared Next.js configuration: security headers, standalone output and the
// same-origin /api proxy to the app's Go API (ADR-0002, ADR-0010).
import path from "node:path";
import { fileURLToPath } from "node:url";

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Validates the Go API origin that /api proxies to, read from `env[name]`.
 * Server-side only. Production builds require https unless the API is on localhost.
 * @param {Record<string, string | undefined>} env
 * @param {string} name the variable holding the origin, e.g. CUSTOMER_API_ORIGIN
 * @returns {string} the normalized origin
 */
export function apiOrigin(env, name) {
  const raw = env[name];
  if (!raw) throw new Error(`${name} is required (the Go API this app proxies /api to)`);
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${name} must be an absolute http(s) URL`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${name} must be an absolute http(s) URL`);
  }
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${name} must be a bare origin, without credentials, path, query or fragment`);
  }
  if (env.NODE_ENV === "production" && url.protocol !== "https:" && !localHosts.has(url.hostname)) {
    throw new Error(`${name} must use https in production unless it is localhost`);
  }
  return url.origin;
}

/**
 * Response headers for every route.
 * @param {{ indexable: boolean, production: boolean, paymentOrigins?: string[], scriptOrigins?: string[] }} options
 *   paymentOrigins may use the Payment Request API (wallets in a payment provider's checkout frame) and be framed; none by default.
 *   scriptOrigins may serve scripts besides the app itself (a payment provider's library); none by default.
 */
export function securityHeaders({ indexable, production, paymentOrigins = [], scriptOrigins = [] }) {
  const payment = paymentOrigins.length ? `payment=(${paymentOrigins.map((o) => `"${o}"`).join(" ")})` : "payment=()";
  const csp = ["frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'"];
  // Production only: the dev server needs eval for fast refresh.
  // shortcut: 'unsafe-inline' stays because Next's inline bootstrap scripts need a per-request nonce (proxy.ts, dynamic rendering); this still blocks eval and scripts from any other origin.
  if (production) {
    // Everything else from the app's own origin. Styles stay inline-capable (Next and Radix set style attributes);
    // images allow data: and blob: (QR codes, generated downloads). A payment provider's library may call its own API.
    const providerApis = scriptOrigins.length ? ["https://*.paddle.com"] : [];
    csp.push(
      "default-src 'self'",
      ["script-src 'self' 'unsafe-inline'", ...scriptOrigins].join(" "),
      ["connect-src 'self'", ...providerApis].join(" "),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      ["frame-src 'self'", ...paymentOrigins].join(" "),
    );
  }
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: `camera=(), microphone=(), geolocation=(), ${payment}` },
    { key: "Content-Security-Policy", value: csp.join("; ") },
  ];
  if (production) headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  if (!indexable) headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  return headers;
}

/**
 * Builds a Next.js config for one app.
 * @param {{ apiOriginVar?: string, indexable: boolean, localOrigin?: string, paymentOrigins?: string[], scriptOrigins?: string[], env?: Record<string, string | undefined> }} options
 *   apiOriginVar names the env variable with this app's Go API origin; omit it for apps without an API.
 *   localOrigin is the app's address in local development (e.g. http://127.0.0.1:3000). Outside production,
 *   requests to localhost redirect there: the API accepts only that Origin, and the IdP returns only there.
 * @returns {import("next").NextConfig}
 */
export function createNextConfig({ apiOriginVar, indexable, localOrigin, paymentOrigins, scriptOrigins, env = process.env }) {
  const origin = apiOriginVar ? apiOrigin(env, apiOriginVar) : undefined;
  const headers = securityHeaders({ indexable, production: env.NODE_ENV === "production", paymentOrigins, scriptOrigins });
  return {
    reactStrictMode: true,
    poweredByHeader: false,
    // Local development runs on 127.0.0.1 (the address the APIs and the IdP accept); the dev
    // server otherwise blocks its own scripts for any host but localhost, so pages never hydrate.
    // DEV_TUNNEL_HOSTS (comma-separated) adds a tunnel host, e.g. for Paddle's sandbox checkout.
    allowedDevOrigins: ["127.0.0.1", ...(env.DEV_TUNNEL_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean)],
    // The dev badge defaults to bottom-left, on top of the console sidebar's footer.
    devIndicators: { position: "bottom-right" },
    output: "standalone",
    outputFileTracingRoot: workspaceRoot,
    transpilePackages: ["@patchpilot/ui", "@patchpilot/api"],
    async headers() {
      return [{ source: "/:path*", headers }];
    },
    async rewrites() {
      return origin ? [{ source: "/api/:path*", destination: `${origin}/:path*` }] : [];
    },
    async redirects() {
      if (!localOrigin || env.NODE_ENV === "production") return [];
      return [{ source: "/:path*", has: [{ type: "host", value: "localhost" }], destination: `${localOrigin}/:path*`, permanent: false }];
    },
  };
}
