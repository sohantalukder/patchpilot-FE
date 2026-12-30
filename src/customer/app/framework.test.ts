import { Framework } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { frameworkLabel, hasCodeUpdates, sdkGuides } from "./framework";

describe("framework", () => {
  it("gives code updates to React Native apps only, and to apps from an API without the field", () => {
    expect(hasCodeUpdates({ framework: Framework.REACT_NATIVE })).toBe(true);
    expect(hasCodeUpdates({ framework: Framework.UNSPECIFIED })).toBe(true);
    for (const f of [Framework.FLUTTER, Framework.NATIVE, Framework.KOTLIN_MULTIPLATFORM]) expect(hasCodeUpdates({ framework: f })).toBe(false);
  });

  it("names each framework and links its SDK guides on the public site", () => {
    expect(frameworkLabel(Framework.NATIVE)).toBe("Native (Kotlin / Swift)");
    expect(sdkGuides(Framework.REACT_NATIVE).map((g) => g.href)).toEqual([expect.stringMatching(/\/docs\/react-native-sdk$/), expect.stringMatching(/\/docs\/sdk\/react-native-data$/)]);
    expect(sdkGuides(Framework.NATIVE).map((g) => g.href)).toEqual([expect.stringMatching(/\/docs\/sdk\/kotlin$/), expect.stringMatching(/\/docs\/sdk\/swift$/)]);
    expect(sdkGuides(Framework.KOTLIN_MULTIPLATFORM)[0]?.href).toMatch(/\/docs\/sdk\/kmp$/);
  });
});
