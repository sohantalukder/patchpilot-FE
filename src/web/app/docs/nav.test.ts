import { describe, expect, it } from "vitest";

import { docNeighbors, docPages } from "./nav";

const expected = [
  "/docs",
  "/docs/get-started",
  "/docs/quickstart",
  "/docs/concepts",
  "/docs/faq",
  "/docs/cli",
  "/docs/api",
  "/docs/react-native-sdk",
  "/docs/sdk/kotlin",
  "/docs/sdk/swift",
  "/docs/sdk/kmp",
  "/docs/sdk/flutter",
  "/docs/sdk/react-native-data",
  "/docs/monitoring",
  "/docs/monitoring/setup",
  "/docs/monitoring/symbols",
  "/docs/monitoring/issues",
  "/docs/monitoring/performance",
  "/docs/monitoring/replay",
  "/docs/monitoring/privacy",
  "/docs/signing",
  "/docs/rollouts",
  "/docs/data",
  "/docs/store-releases",
  "/docs/ci",
  "/docs/webhooks",
  "/docs/ai",
  "/docs/migrate",
  "/docs/store-policy",
  "/docs/troubleshooting",
  "/docs/billing",
  "/docs/changelog",
  "/docs/support",
  "/docs/security",
];

describe("docs navigation", () => {
  it("lists every page once, in reading order", () => {
    expect(docPages.map((p) => p.href)).toEqual(expected);
  });

  it("links each page to the one before and after it", () => {
    expected.forEach((href, i) => {
      const { page, prev, next } = docNeighbors(href);
      expect(page.href).toBe(href);
      expect(prev?.href).toBe(expected[i - 1]);
      expect(next?.href).toBe(expected[i + 1]);
    });
  });

  it("has no previous page at the start and no next page at the end", () => {
    expect(docNeighbors("/docs").prev).toBeUndefined();
    expect(docNeighbors("/docs/security").next).toBeUndefined();
  });

  it("refuses an unknown page", () => {
    expect(() => docNeighbors("/docs/nope")).toThrow();
  });
});
