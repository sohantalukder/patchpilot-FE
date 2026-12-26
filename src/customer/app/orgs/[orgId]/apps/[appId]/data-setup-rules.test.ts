import { Framework, Platform } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { dataSetupSteps } from "./data-setup-rules";

const all = (f: Framework, p: Platform) => dataSetupSteps(f, p, "shop").map((s) => s.command).join("\n");

describe("dataSetupSteps", () => {
  it("targets the chosen platform in every per-platform command", () => {
    const ios = all(Framework.FLUTTER, Platform.IOS);
    expect(ios).toContain("--platform ios");
    expect(ios).not.toContain("--platform android");
    expect(all(Framework.FLUTTER, Platform.ANDROID)).not.toContain("--platform ios");
  });

  it("writes the embedded file where each framework's store build reads it", () => {
    expect(all(Framework.FLUTTER, Platform.ANDROID)).toContain("--out android/app/src/main/assets/PatchPilotData.embedded.json");
    expect(all(Framework.FLUTTER, Platform.IOS)).toContain("--out ios/Runner/PatchPilotData.embedded.json");
    expect(all(Framework.KOTLIN_MULTIPLATFORM, Platform.ANDROID)).toContain("--out androidApp/src/main/assets/");
    expect(all(Framework.NATIVE, Platform.ANDROID)).toContain("--out app/src/main/assets/");
  });

  it("goes from linking the project to a signed rollout", () => {
    const steps = dataSetupSteps(Framework.NATIVE, Platform.ANDROID, "shop");
    expect(steps.map((s) => s.title)).toEqual(["Link your project", "Create a schema", "Embed the defaults in your store build", "Draft and sign a change", "Roll it out"]);
    expect(steps[0]!.command).toContain("patchpilot init --app shop");
    expect(steps[4]!.command).toContain("deploy create --track data");
  });
});
