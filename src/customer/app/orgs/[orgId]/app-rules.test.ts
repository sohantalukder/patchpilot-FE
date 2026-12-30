import { Platform } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { platformLabel, shortFingerprint, slugError, slugFromName, storeIdError, updateCreateCommand } from "./app-rules";

describe("app rules", () => {
  it("suggests a slug from a name", () => {
    expect(slugFromName("My Shop App")).toBe("my-shop-app");
    expect(slugFromName("  Café — Orders! ")).toBe("cafe-orders");
    expect(slugFromName("x".repeat(60))).toHaveLength(40);
  });

  it("checks slugs like the API", () => {
    expect(slugError("shop")).toBeUndefined();
    expect(slugError("ab")).toBeDefined();
    expect(slugError("-shop")).toBeDefined();
    expect(slugError("Shop")).toBeDefined();
    expect(slugError("")).toBe("Enter a slug.");
  });

  it("checks store IDs per platform", () => {
    expect(storeIdError("com.example.shop", Platform.ANDROID)).toBeUndefined();
    expect(storeIdError("shop", Platform.ANDROID)).toBe("The application ID looks like com.example.app.");
    expect(storeIdError("", Platform.IOS)).toBe("Enter the bundle ID.");
  });

  it("labels platforms and shortens fingerprints", () => {
    expect(platformLabel(Platform.IOS)).toBe("iOS");
    expect(platformLabel(Platform.ANDROID)).toBe("Android");
    expect(shortFingerprint("rn1-" + "a".repeat(64))).toBe("rn1-aaaaaaaaaaaa…");
  });
});

describe("updateCreateCommand", () => {
  it("builds the bundle first, then creates the update from patchpilot bundle's output", () => {
    expect(updateCreateCommand(Platform.IOS)).toMatch(/^patchpilot bundle --platform ios\n/);
    expect(updateCreateCommand(Platform.IOS)).toContain("--platform ios --bundle build/patchpilot/ios/bundle/main.jsbundle --assets build/patchpilot/ios/assets");
    expect(updateCreateCommand(Platform.ANDROID)).toContain("--bundle build/patchpilot/android/bundle/index.android.bundle");
  });
});
