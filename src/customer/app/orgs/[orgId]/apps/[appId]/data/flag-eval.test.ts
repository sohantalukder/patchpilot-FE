import { describe, expect, it } from "vitest";

import { evaluate, flagBucket, type Flag, type FlagContext } from "./flag-eval";
import vectors from "./flag-vectors.json";

const flags = vectors.flags as Flag[];
const cases = vectors.cases as { name: string; flag: string; context: FlagContext; expect: string; bucket?: number }[];

describe("flag evaluation against the shared data protocol vectors", () => {
  it("has every flag case", () => {
    expect(cases).toHaveLength(34);
  });

  it.each(cases.map((c) => [c.name, c] as const))("%s", async (_name, c) => {
    const flag = flags.find((f) => f.key === c.flag)!;
    const got = await evaluate(flag, c.context);
    expect(got.variant).toBe(c.expect);
    if (c.bucket !== undefined) {
      expect(await flagBucket(c.context.appId, flag.key, flag.seed, c.context.installationId)).toBe(c.bucket);
      expect(got.bucket).toBe(c.bucket);
    }
  });
});
