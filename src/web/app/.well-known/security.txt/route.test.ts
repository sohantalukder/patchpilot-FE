import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

describe("GET /.well-known/security.txt", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("points at the support form when no address is configured", async () => {
    vi.stubEnv("SECURITY_CONTACT", "");
    vi.stubEnv("PUBLIC_SITE_ORIGIN", "https://www.example.test");
    const res = GET();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("Contact: https://www.example.test/support?topic=security\n");
    expect(text).toContain("Policy: https://www.example.test/docs/security\n");
  });

  it("serves the configured address with RFC 9116 fields", async () => {
    vi.stubEnv("SECURITY_CONTACT", "mailto:security@example.test");
    vi.stubEnv("PUBLIC_SITE_ORIGIN", "https://www.example.test");
    const res = GET();
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    const text = await res.text();
    expect(text).toContain("Contact: mailto:security@example.test\n");
    expect(text).toMatch(/Expires: \d{4}-\d{2}-\d{2}T/);
    expect(text).toContain("Preferred-Languages: en\n");
    expect(text).toContain("Canonical: https://www.example.test/.well-known/security.txt\n");
  });
});
