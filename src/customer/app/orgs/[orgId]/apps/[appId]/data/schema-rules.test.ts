import { describe, expect, it } from "vitest";

import { checkValue, emptyKey, keyErrors, keyLimits, keysJson, parseKeys, schemaRefError, type KeyDraft } from "./schema-rules";

const key = (over: Partial<KeyDraft>): KeyDraft => ({ ...emptyKey(), ...over });

describe("schema key rules", () => {
  it("checks names, duplicates and defaults against the key's own limits", () => {
    const errors = keyErrors([
      key({ key: "Title", default: "x" }),
      key({ key: "maxItems", type: "int", default: "5", min: "10", max: "100" }),
      key({ key: "maxItems", type: "int", default: "20" }),
      key({ key: "mode", type: "string", default: "c", enumText: "a\nb" }),
      key({ key: "name", type: "string", default: "abcd", maxLength: "3" }),
    ]);
    expect(errors["0.key"]).toMatch(/lowercase letter/);
    expect(errors["1.default"]).toBe("At least 10.");
    expect(errors["2.key"]).toBe("Another key has this name.");
    expect(errors["3.default"]).toBe("One of: a, b.");
    expect(errors["4.default"]).toBe("At most 3 bytes.");
  });

  it("checks the options themselves", () => {
    const errors = keyErrors([
      key({ key: "a", type: "double", default: "1", min: "5", max: "2" }),
      key({ key: "b", type: "int", default: "1", enumText: "1\n01" }),
      key({ key: "c", type: "int", default: "1", enumText: "1\n1" }),
      key({ key: "d", type: "string", default: "", maxLength: "5000" }),
      key({ key: "e", type: "int", default: "", min: "1" }),
    ]);
    expect(errors["0.max"]).toBe("Max is below min.");
    expect(errors["1.enumText"]).toMatch(/"01"/);
    expect(errors["2.enumText"]).toBe("Each allowed value once.");
    expect(errors["3.maxLength"]).toMatch(/1 to 4096/);
    expect(errors["4.default"]).toMatch(/whole number/);
    expect(keyErrors([key({ key: "ok", default: "" })])).toEqual({});
  });

  it("writes only the options a type takes, with exact numbers", () => {
    const json = keysJson([
      key({ key: "limit", type: "int", default: "9223372036854775807", min: "1", maxLength: "9", description: " Rows per page " }),
      key({ key: "on", type: "bool", default: "true", enumText: "x" }),
    ]);
    expect(json).toBe('[{"key":"limit","type":"int","default":9223372036854775807,"min":1,"description":"Rows per page"},{"key":"on","type":"bool","default":true}]');
  });

  it("reads the API's keys and describes their limits", () => {
    const [limit, mode] = parseKeys('[{"key":"limit","type":"int","default":20,"min":1,"max":100},{"key":"mode","type":"string","default":"a","enum":["a","b"],"maxLength":8}]');
    expect(keyLimits(limit!)).toBe("1 to 100");
    expect(keyLimits(mode!)).toBe("one of a, b; up to 8 bytes");
    expect(checkValue(limit!, "101")).toBe("At most 100.");
    expect(checkValue(limit!, "50")).toBeUndefined();
    expect(parseKeys("not json")).toEqual([]);
  });

  it("checks a new schema's name and major", () => {
    expect(schemaRefError("app-config", "1")).toEqual({ name: undefined, major: undefined });
    expect(schemaRefError("-bad", "0").name).toMatch(/Lowercase/);
    expect(schemaRefError("ok", "1000001").major).toMatch(/1 to 1,000,000/);
  });
});
