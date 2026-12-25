import { describe, expect, it } from "vitest";

import { numberText, parseExact, rawNumber } from "./exact-json";

describe("exact JSON", () => {
  it("keeps int64 and decimal source text through a round trip", () => {
    const text = '{"big":9223372036854775807,"ratio":1.50,"list":[-0,2e3]}';
    const value = parseExact(text) as { big: unknown };
    expect(numberText(value.big)).toBe("9223372036854775807");
    expect(JSON.stringify(value)).toBe(text);
  });

  it("writes a raw number as given and leaves other values alone", () => {
    expect(JSON.stringify({ n: rawNumber("12345678901234567890"), s: "x" })).toBe('{"n":12345678901234567890,"s":"x"}');
    expect(numberText("12")).toBeUndefined();
  });
});
