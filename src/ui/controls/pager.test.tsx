import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { usePageTokens } from "./pager";

describe("usePageTokens", () => {
  it("goes back to page 1 in the same render a new reset key arrives", () => {
    const tokens: string[] = [];
    const { result, rerender } = renderHook(({ k }) => {
      const pages = usePageTokens(k);
      tokens.push(pages.token ?? "");
      return pages;
    }, { initialProps: { k: "a" } });
    act(() => result.current.next("t2"));
    expect(result.current).toMatchObject({ page: 2, token: "t2" });
    tokens.length = 0;
    rerender({ k: "b" });
    expect(tokens).not.toContain("t2");
    expect(result.current).toMatchObject({ page: 1, token: "" });
  });

  it("keeps the page while the key stays the same", () => {
    const { result, rerender } = renderHook(({ k }) => usePageTokens(k), { initialProps: { k: "a" } });
    act(() => result.current.next("t2"));
    rerender({ k: "a" });
    expect(result.current).toMatchObject({ page: 2, token: "t2" });
    act(() => result.current.previous());
    expect(result.current.page).toBe(1);
  });
});
