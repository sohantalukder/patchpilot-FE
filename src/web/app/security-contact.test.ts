import { describe, expect, it } from "vitest";

import { securityContact } from "./security-contact";

describe("securityContact", () => {
  it("uses the configured address on the configured origin", () => {
    expect(securityContact({ SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN: "https://www.example.test/" })).toEqual({
      contact: "mailto:security@example.test",
      origin: "https://www.example.test",
      email: true,
    });
    expect(securityContact({ SECURITY_CONTACT: "https://example.test/report", PUBLIC_SITE_ORIGIN: "http://127.0.0.1:3002" })?.origin).toBe(
      "http://127.0.0.1:3002",
    );
  });

  it("falls back to the support form with the Security topic when no valid address is set", () => {
    const origin = "https://www.example.test";
    for (const SECURITY_CONTACT of [undefined, "", "security@example.test", "http://example.test/report"]) {
      expect(securityContact({ SECURITY_CONTACT, PUBLIC_SITE_ORIGIN: origin })).toEqual({
        contact: "https://www.example.test/support?topic=security",
        origin,
        email: false,
      });
    }
  });

  it("uses the site's own address when PUBLIC_SITE_ORIGIN is missing or unusable", () => {
    for (const PUBLIC_SITE_ORIGIN of [undefined, "http://www.example.test", "https://www.example.test/docs", "not a url"]) {
      const c = securityContact({ SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN });
      expect(c?.contact).toBe("mailto:security@example.test");
      expect(c?.origin).toMatch(/^https?:\/\//);
    }
  });
});
