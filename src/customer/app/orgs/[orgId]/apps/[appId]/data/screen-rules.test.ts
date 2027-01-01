import { describe, expect, it } from "vitest";

import resolved from "./screen-resolved.json";
import { customNames, describeAction, readScreen, splitFailure } from "./screen-rules";

// A copy of patchpilot-BE docs/spec/vectors/ui-v1-resolved.json: the resolved form the Go, Kotlin and Swift
// implementations all produce for the first ui-v1 vector.
const fixture = JSON.stringify(resolved);

describe("screen rules", () => {
  it("reads the shared resolved fixture", () => {
    const s = readScreen(fixture)!;
    expect(s.screen).toBe("home");
    expect(s.root.type).toBe("column");
    expect(customNames(s.root)).toEqual(["loyaltyBadge"]);
  });

  it("refuses text that isn't a resolved screen", () => {
    expect(readScreen("")).toBeUndefined();
    expect(readScreen('{"ui":1}')).toBeUndefined();
  });

  it("describes each kind of action", () => {
    expect(describeAction({ navigate: "/sale" })).toBe("Goes to /sale");
    expect(describeAction({ openUrl: "https://example.com/terms" })).toBe("Opens https://example.com/terms");
    expect(describeAction({ call: "remind", args: { days: 3, note: "x" } })).toBe('Calls remind(days: 3, note: "x")');
    expect(describeAction({ call: "refresh", args: {} })).toBe("Calls refresh()");
  });

  it("splits a failure into its class and reason", () => {
    expect(splitFailure("binding: \"maxItems\" is not a string config value")).toEqual({ kind: "binding", reason: '"maxItems" is not a string config value' });
    expect(splitFailure("parse")).toEqual({ kind: "parse", reason: "" });
  });
});
