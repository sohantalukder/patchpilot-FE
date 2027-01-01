import { describe, expect, it } from "vitest";

import { addTerm, filterAsQuery, queryTokens, quoteValue, removeTerm } from "./issue-query";

describe("queryTokens", () => {
  it("splits keys, negations, quotes and free text as the API does", () => {
    expect(queryTokens(' is:unresolved  !priority:low device:"Pixel 8" "no element" http://x:y  msg:"say \\"hi\\""')).toEqual([
      { raw: "is:unresolved", key: "is", value: "unresolved", not: false },
      { raw: "!priority:low", key: "priority", value: "low", not: true },
      { raw: 'device:"Pixel 8"', key: "device", value: "Pixel 8", not: false },
      { raw: '"no element"', key: "", value: "no element", not: false },
      { raw: "http://x:y", key: "http", value: "//x:y", not: false },
      { raw: 'msg:"say \\"hi\\""', key: "msg", value: 'say "hi"', not: false },
    ]);
  });
});

describe("terms", () => {
  it("quotes values with spaces or quotes, and adds and removes terms", () => {
    expect(quoteValue("Pixel 8")).toBe('"Pixel 8"');
    expect(quoteValue('a"b')).toBe('"a\\"b"');
    expect(quoteValue("4.2.0")).toBe("4.2.0");
    expect(addTerm(" is:unresolved ", "level:fatal")).toBe("is:unresolved level:fatal");
    expect(addTerm("", " ")).toBe("");
    expect(removeTerm('is:unresolved device:"Pixel 8" timeout', 1)).toBe("is:unresolved timeout");
  });

  it("turns a saved search from before the query language into a query", () => {
    expect(
      filterAsQuery({ query: "", state: "unresolved", substatus: "escalating", priority: "high", assignee: "me", platform: "ios", appVersion: "4.2 beta", search: " pay ", bookmarkedOnly: true }),
    ).toBe('is:unresolved is:escalating priority:high assigned:me platform:ios release:"4.2 beta" is:bookmarked pay');
    expect(filterAsQuery({ query: "level:fatal", state: "", substatus: "", priority: "", assignee: "", platform: "", appVersion: "", search: "", bookmarkedOnly: false })).toBe("level:fatal");
  });
});
