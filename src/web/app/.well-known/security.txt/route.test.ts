import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

describe("GET /.well-known/security.txt", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is not served until the contact and the site origin are set", async () => {
    vi.stubEnv("SECURITY_CONTACT", "");
    vi.stubEnv("PUBLIC_SITE_ORIGIN", "https://www.example.test");
    const res = GET();
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain("Contact:");
  });

  it("serves the RFC 9116 fields with an expiry under a year away", async () => {
    vi.stubEnv("SECURITY_CONTACT", "mailto:security@example.test");
    vi.stubEnv("PUBLIC_SITE_ORIGIN", "https://www.example.test");
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    const text = await res.text();
    expect(text).toContain("Contact: mailto:security@example.test\n");
    expect(text).toContain("Preferred-Languages: en\n");
    expect(text).toContain("Canonical: https://www.example.test/.well-known/security.txt\n");
    expect(text).toContain("Policy: https://www.example.test/docs/security\n");
    const expires = Date.parse(/^Expires: (.+)$/m.exec(text)?.[1] ?? "");
    expect(expires).toBeGreaterThan(Date.parse("2026-12-28T00:00:00Z"));
    expect(expires).toBeLessThan(Date.parse("2027-12-28T00:00:00Z"));
  });
});
