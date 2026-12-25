import { describe, expect, it } from "vitest";

import { flagDrafts, flagErrors, flagsJson, newFlag, newSeed, type FlagDraft } from "./flag-model";
import vectors from "./flag-vectors.json";

const checkout: FlagDraft = {
  key: "checkout.v2",
  type: "string",
  variants: [
    { name: "off", value: "off" },
    { name: "new", value: "new" },
  ],
  default: "off",
  seed: "seed-checkout-0001",
  rules: [
    { conditions: [{ field: "attribute", op: "in", name: "tier", value: "gold, platinum" }], serve: "variant", variant: "new", split: [] },
    {
      conditions: [],
      serve: "split",
      variant: "",
      split: [
        { variant: "off", percent: "90" },
        { variant: "new", percent: "10" },
      ],
    },
  ],
};

describe("flag drafts", () => {
  it("makes URL-safe seeds the protocol accepts", () => {
    expect(newSeed()).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(flagErrors([{ ...newFlag(), key: "dark_mode" }])).toEqual({});
  });

  it("writes the protocol shape: names only on attributes, values for in, basis points for splits", () => {
    expect(JSON.parse(flagsJson([checkout]))).toEqual([
      {
        key: "checkout.v2",
        variants: { off: { type: "string", value: "off" }, new: { type: "string", value: "new" } },
        default: "off",
        seed: "seed-checkout-0001",
        rules: [
          { conditions: [{ field: "attribute", name: "tier", op: "in", values: ["gold", "platinum"] }], variant: "new" },
          { conditions: [], split: [{ variant: "off", basisPoints: 9000 }, { variant: "new", basisPoints: 1000 }] },
        ],
      },
    ]);
  });

  it("reads the vectors' flags back to the same protocol JSON", () => {
    const drafts = flagDrafts(JSON.stringify(vectors.flags));
    expect(flagErrors(drafts)).toEqual({});
    expect(JSON.parse(flagsJson(drafts))).toEqual(vectors.flags);
    expect(flagDrafts("oops")).toEqual([]);
  });

  it("explains splits that don't add up and conditions with bad values", () => {
    const bad: FlagDraft = {
      ...checkout,
      variants: [...checkout.variants, { name: "new", value: "x" }],
      default: "gone",
      rules: [
        { conditions: [{ field: "appVersion", op: "gte", name: "", value: "2.0-beta" }], serve: "variant", variant: "nope", split: [] },
        { conditions: [{ field: "platform", op: "in", name: "", value: "android, web" }], serve: "split", variant: "", split: [{ variant: "off", percent: "60" }, { variant: "new", percent: "30" }] },
        { conditions: [{ field: "attribute", op: "eq", name: "Tier", value: "gold" }], serve: "split", variant: "", split: [{ variant: "off", percent: "50" }, { variant: "off", percent: "50" }] },
      ],
    };
    const errors = flagErrors([bad, { ...checkout }]);
    expect(errors["0.v2.name"]).toBe("Another variant has this name.");
    expect(errors["0.default"]).toBe("Choose one of the variants.");
    expect(errors["0.r0.c0.value"]).toMatch(/version like/);
    expect(errors["0.r0.variant"]).toBe("Choose one of the variants.");
    expect(errors["0.r1.c0.value"]).toBe("Use android or ios.");
    expect(errors["0.r1.split"]).toBe("The parts add up to 90%; they must add up to 100%.");
    expect(errors["0.r2.c0.name"]).toMatch(/lowercase letter/);
    expect(errors["0.r2.split"]).toBe("Each variant once per split.");
    expect(errors["1.key"]).toBe("Another flag has this key.");
  });
});
