import { describe, expect, it } from "vitest";

import { fromJsonText, toValue, valueError } from "./value-rules";

describe("typed values", () => {
  it("accepts each type's valid text and explains the rest", () => {
    expect(valueError("bool", "true")).toBeUndefined();
    expect(valueError("bool", "yes")).toMatch(/true or false/);
    expect(valueError("int", "-9223372036854775808")).toBeUndefined();
    expect(valueError("int", "9223372036854775808")).toMatch(/64 bits/);
    expect(valueError("int", "1.5")).toMatch(/whole number/);
    expect(valueError("int", "01")).toMatch(/whole number/);
    expect(valueError("double", "2.5e3")).toBeUndefined();
    expect(valueError("double", "1e400")).toMatch(/too large/);
    expect(valueError("double", "NaN")).toMatch(/number/);
    expect(valueError("string", "")).toBeUndefined();
    expect(valueError("string", "é".repeat(2049))).toMatch(/4,096 bytes/);
    expect(valueError("json", '{"a":[1,2]}')).toBeUndefined();
    expect(valueError("json", "{a:1}")).toMatch(/valid JSON/);
    expect(valueError("json", "[".repeat(33) + "]".repeat(33))).toMatch(/32 levels/);
    expect(valueError("json", "[".repeat(32) + "]".repeat(32))).toBeUndefined();
  });

  it("round-trips exact digits between text and JSON", () => {
    expect(JSON.stringify({ n: toValue("int", " 9223372036854775807 ") })).toBe('{"n":9223372036854775807}');
    expect(JSON.stringify(toValue("json", '{"big": 12345678901234567890}'))).toBe('{"big":12345678901234567890}');
    expect(fromJsonText("int", "9223372036854775807")).toBe("9223372036854775807");
    expect(fromJsonText("string", '"hi"')).toBe("hi");
    expect(fromJsonText("bool", "false")).toBe("false");
    expect(fromJsonText("json", '{"a":1.50}')).toBe('{"a":1.50}');
  });
});
