import { describe, expect, it } from "vitest";

import { msText, shareText, startGroups, vitalsFromUrl, vitalsToUrl } from "./vitals-rules";

describe("vitals rules", () => {
  it("writes shares and durations", () => {
    expect(shareText(3n, 200n)).toBe("1.5%");
    expect(shareText(0n, 0n)).toBe("—");
    expect(msText(640.4)).toBe("640 ms");
    expect(msText(6200)).toBe("6.2 s");
  });

  it("groups starts into overall and per release", () => {
    const g = startGroups([
      { op: "app.start.cold", version: "", count: 10n },
      { op: "app.start.cold", version: "4.2.0", count: 6n },
    ] as never);
    expect(g[0]!.all?.count).toBe(10n);
    expect(g[0]!.releases).toHaveLength(1);
    expect(g[1]!.all).toBeUndefined();
  });

  it("keeps the view in the URL", () => {
    expect(vitalsFromUrl("?days=90&platform=web")).toEqual({ days: 7, platform: "", version: "" });
    const v = { days: 30, platform: "ios", version: "4.2.0" };
    expect(vitalsFromUrl(vitalsToUrl("", v))).toEqual(v);
    expect(vitalsToUrl("", vitalsFromUrl(""))).toBe("");
  });
});
