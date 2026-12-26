import { describe, expect, it } from "vitest";
import { createNextConfig, securityHeaders } from "../next.js";

const header = (list, key) => list.find((h) => h.key === key)?.value;

describe("securityHeaders", () => {
  it("sets baseline headers and forbids framing", () => {
    const h = securityHeaders({ indexable: true, production: false });
    expect(header(h, "X-Content-Type-Options")).toBe("nosniff");
    expect(header(h, "X-Frame-Options")).toBe("DENY");
    expect(header(h, "Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(header(h, "Strict-Transport-Security")).toBeUndefined();
    expect(header(h, "X-Robots-Tag")).toBeUndefined();
  });

  it("adds HSTS in production and noindex for consoles", () => {
    const h = securityHeaders({ indexable: false, production: true });
    expect(header(h, "Strict-Transport-Security")).toMatch(/max-age=\d+/);
    expect(header(h, "X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("restricts scripts and frames in production only", () => {
    const dev = header(securityHeaders({ indexable: true, production: false }), "Content-Security-Policy");
    expect(dev).not.toContain("script-src");
    expect(dev).toContain("base-uri 'none'");
    const prod = header(securityHeaders({ indexable: false, production: true, paymentOrigins: ["https://buy.paddle.com"], scriptOrigins: ["https://cdn.paddle.com"] }), "Content-Security-Policy");
    expect(prod).toContain("script-src 'self' 'unsafe-inline' https://cdn.paddle.com");
    expect(prod).toContain("frame-src 'self' https://buy.paddle.com");
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).toContain("default-src 'self'");
    expect(prod).toContain("connect-src 'self' https://*.paddle.com");
    expect(header(securityHeaders({ indexable: true, production: true }), "Content-Security-Policy")).toContain("connect-src 'self';");
  });

  it("sends HSTS for subdomains too and a referrer policy", () => {
    const h = securityHeaders({ indexable: false, production: true });
    expect(header(h, "Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains");
    expect(header(h, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("allows payments only for the origins an app names", () => {
    expect(header(securityHeaders({ indexable: false, production: true }), "Permissions-Policy")).toContain("payment=()");
    const paddle = securityHeaders({ indexable: false, production: true, paymentOrigins: ["https://buy.paddle.com"] });
    expect(header(paddle, "Permissions-Policy")).toContain('payment=("https://buy.paddle.com")');
  });
});

describe("createNextConfig", () => {
  it("proxies /api to the validated origin", async () => {
    const config = createNextConfig({ apiOriginVar: "CUSTOMER_API_ORIGIN", indexable: false, env: { CUSTOMER_API_ORIGIN: "http://127.0.0.1:8080" } });
    expect(await config.rewrites()).toEqual([{ source: "/api/:path*", destination: "http://127.0.0.1:8080/:path*" }]);
    expect(config.poweredByHeader).toBe(false);
    expect(config.allowedDevOrigins).toEqual(["127.0.0.1"]);
  });

  it("lets the dev server serve named tunnel hosts", () => {
    const config = createNextConfig({ indexable: false, env: { DEV_TUNNEL_HOSTS: "a.trycloudflare.com, b.example.dev," } });
    expect(config.allowedDevOrigins).toEqual(["127.0.0.1", "a.trycloudflare.com", "b.example.dev"]);
  });

  it("has no proxy for apps without an API", async () => {
    const config = createNextConfig({ indexable: true, env: {} });
    expect(await config.rewrites()).toEqual([]);
  });

  it("sends localhost to the app's local origin in development only", async () => {
    const dev = createNextConfig({ indexable: false, localOrigin: "http://127.0.0.1:3001", env: { NODE_ENV: "development" } });
    expect(await dev.redirects()).toEqual([
      { source: "/:path*", has: [{ type: "host", value: "localhost" }], destination: "http://127.0.0.1:3001/:path*", permanent: false },
    ]);
    const prod = createNextConfig({ indexable: false, localOrigin: "http://127.0.0.1:3001", env: { NODE_ENV: "production" } });
    expect(await prod.redirects()).toEqual([]);
    expect(await createNextConfig({ indexable: true, env: {} }).redirects()).toEqual([]);
  });

  it("fails the build when a proxied app has no valid API_ORIGIN", () => {
    expect(() => createNextConfig({ apiOriginVar: "ADMIN_API_ORIGIN", indexable: false, env: {} })).toThrow(/ADMIN_API_ORIGIN is required/);
  });
});
