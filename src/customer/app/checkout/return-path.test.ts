import { describe, expect, it } from "vitest";

import { backUrl, returnPath, withReturn } from "./return-path";

describe("checkout return path", () => {
  it("keeps local paths and drops everything else", () => {
    expect(returnPath("/orgs/o1/billing")).toBe("/orgs/o1/billing");
    for (const bad of [null, "", "https://evil.test", "//evil.test", "/\\evil.test", "orgs"]) expect(returnPath(bad)).toBe("/");
  });

  it("goes back on the configured console origin, never one from the URL", () => {
    expect(backUrl("/orgs/o1/billing")).toBe("/orgs/o1/billing");
    expect(backUrl("/orgs/o1/billing", "http://127.0.0.1:3000/")).toBe("http://127.0.0.1:3000/orgs/o1/billing");
    expect(backUrl("https://evil.test/x", "http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000/");
  });

  it("adds the return path to Paddle's checkout URL", () => {
    expect(withReturn("https://pay.example/checkout?_ptxn=txn_1", "/orgs/o1/billing")).toBe("https://pay.example/checkout?_ptxn=txn_1&return=%2Forgs%2Fo1%2Fbilling");
  });
});
