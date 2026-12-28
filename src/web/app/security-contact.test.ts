import { describe, expect, it } from "vitest";

import { securityContact } from "./security-contact";

describe("securityContact", () => {
  it("returns the contact and a bare origin", () => {
    expect(securityContact({ SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN: "https://www.example.test/" })).toEqual({
      contact: "mailto:security@example.test",
      origin: "https://www.example.test",
    });
    expect(securityContact({ SECURITY_CONTACT: "https://example.test/report", PUBLIC_SITE_ORIGIN: "http://127.0.0.1:3002" })?.origin).toBe(
      "http://127.0.0.1:3002",
    );
  });

  it("returns null when either value is missing or unsafe", () => {
    const origin = "https://www.example.test";
    for (const env of [
      {},
      { PUBLIC_SITE_ORIGIN: origin },
      { SECURITY_CONTACT: "mailto:security@example.test" },
      { SECURITY_CONTACT: "security@example.test", PUBLIC_SITE_ORIGIN: origin },
      { SECURITY_CONTACT: "http://example.test/report", PUBLIC_SITE_ORIGIN: origin },
      { SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN: "http://www.example.test" },
      { SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN: "https://www.example.test/docs" },
      { SECURITY_CONTACT: "mailto:security@example.test", PUBLIC_SITE_ORIGIN: "not a url" },
    ]) {
      expect(securityContact(env)).toBeNull();
    }
  });
});
