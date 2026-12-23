import { describe, expect, it } from "vitest";

import { toApiStatusState } from "./state";

describe("toApiStatusState", () => {
  it.each([
    [{ isPending: true, isError: false, data: undefined }, "checking"],
    [{ isPending: false, isError: true, data: undefined }, "unreachable"],
    [{ isPending: false, isError: false, data: true }, "ready"],
    [{ isPending: false, isError: false, data: false }, "not_ready"],
  ] as const)("%o -> %s", (query, expected) => {
    expect(toApiStatusState(query)).toBe(expected);
  });
});
