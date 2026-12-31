import type { ErrorException } from "@patchpilot/api/customer";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CauseChain } from "./cause-chain";

afterEach(cleanup);

const frame = (fn: string, file: string, inApp: boolean) => ({ function: fn, file, module: "", line: 10n, column: 2n, inApp, address: "" });
const chain = [
  { type: "TypeError", message: "<script>alert(1)</script>", language: "javascript", frames: [frame("addToCart", "src/cart.ts", true), frame("dispatch", "node_modules/react.js", false), frame("run", "javascript:alert(1)", false)] },
  { type: "NetworkError", message: "timeout", language: "javascript", frames: [] },
] as unknown as ErrorException[];

describe("CauseChain", () => {
  it("shows each error of the chain with in-app frames open and library frames folded", () => {
    render(<CauseChain exceptions={chain} rawTrace="" />);
    expect(screen.getByRole("heading", { name: "TypeError" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "NetworkError" })).toBeTruthy();
    expect(screen.getByText("Caused by")).toBeTruthy();
    expect(screen.getByText("addToCart")).toBeTruthy();
    expect(screen.getByText("src/cart.ts:10:2")).toBeTruthy();
    expect(screen.getByText("2 library frames").tagName).toBe("SUMMARY");
  });

  it("keeps markup and javascript: file names as inert text", () => {
    const { container } = render(<CauseChain exceptions={chain} rawTrace="" />);
    expect(screen.getByText("<script>alert(1)</script>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText("javascript:alert(1):10:2").closest("a")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
  });

  it("shows the raw trace when no error has frames", () => {
    render(<CauseChain exceptions={[chain[1]!]} rawTrace={"java.lang.IllegalStateException\n\tat Main.run"} />);
    expect(screen.getByRole("heading", { name: "Raw trace" })).toBeTruthy();
    expect(screen.getByText(/at Main\.run/).closest("pre")).toBeTruthy();
  });
});
