import type { ErrorException, ErrorThread } from "@patchpilot/api/customer";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CauseChain, ThreadList } from "./cause-chain";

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

  it("unfolds library frames in the full stack, reverses the order on request, and writes the chain as text in raw", () => {
    const { rerender } = render(<CauseChain exceptions={chain} rawTrace="" view="full" />);
    expect(screen.queryByText("2 library frames")).toBeNull();
    expect(screen.getAllByRole("listitem").map((li) => li.firstChild?.textContent)).toEqual(["addToCart", "dispatch", "run"]);
    rerender(<CauseChain exceptions={chain} rawTrace="" view="full" oldestFirst />);
    expect(screen.getAllByRole("listitem").map((li) => li.firstChild?.textContent)).toEqual(["run", "dispatch", "addToCart"]);
    rerender(<CauseChain exceptions={chain} rawTrace="" view="raw" />);
    expect(screen.getByLabelText("Raw stack trace").textContent).toBe(
      "TypeError: <script>alert(1)</script>\n    at addToCart (src/cart.ts:10:2)\n    at dispatch (node_modules/react.js:10:2)\n    at run (javascript:alert(1):10:2)\nCaused by: NetworkError: timeout",
    );
  });

  it("shows the raw trace when no error has frames", () => {
    render(<CauseChain exceptions={[chain[1]!]} rawTrace={"java.lang.IllegalStateException\n\tat Main.run"} />);
    expect(screen.getByRole("heading", { name: "Raw trace" })).toBeTruthy();
    expect(screen.getByText(/at Main\.run/).closest("pre")).toBeTruthy();
  });

  it("shows source lines as text, open for the top in-app frame only", () => {
    const context = (line: string) => ({ pre: ["function add(item) {"], line, post: ["}"] });
    const withSource = [
      {
        type: "TypeError",
        message: "boom",
        language: "javascript",
        frames: [
          { ...frame("addToCart", "src/cart.ts", true), line: 42n, context: context("  <img src=x onerror=alert(1)>") },
          { ...frame("checkout", "src/checkout.ts", true), context: context("  pay();") },
        ],
      },
    ] as unknown as ErrorException[];
    const { container } = render(<CauseChain exceptions={withSource} rawTrace="" />);
    const sources = container.querySelectorAll("details");
    expect(sources).toHaveLength(2);
    expect(sources[0]!.open).toBe(true);
    expect(sources[1]!.open).toBe(false);
    expect(screen.getByText("<img src=x onerror=alert(1)>").textContent).toBe("  <img src=x onerror=alert(1)>");
    expect(container.querySelector("img")).toBeNull();
    const rows = sources[0]!.querySelectorAll("pre > span");
    expect([...rows].map((r) => r.firstElementChild?.textContent)).toEqual(["41", "42", "43"]);
    expect(rows[1]!.textContent).toContain("this frame's line");
  });

  it("shows no source control for frames without context", () => {
    const { container } = render(<CauseChain exceptions={chain} rawTrace="" />);
    expect(container.querySelectorAll("details")).toHaveLength(1);
    expect(screen.queryByText("Source")).toBeNull();
  });
});

describe("ThreadList", () => {
  const threads = [
    { name: "main", failing: true, language: "jvm", frames: [frame("onCreate", "MainActivity.kt", true)] },
    { name: "<img src=x onerror=alert(1)>", failing: false, language: "native", frames: [{ function: "", file: "", module: "libc.so", line: 0n, column: 0n, inApp: false, address: "0x4e0e8" }] },
  ] as unknown as ErrorThread[];

  it("folds each thread, marks the failing one and keeps names as text", () => {
    const { container } = render(<ThreadList threads={threads} />);
    expect(screen.getByRole("heading", { name: "Threads (2)" })).toBeTruthy();
    expect(screen.getByText("Failing").closest("summary")?.textContent).toContain("main");
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("libc.so 0x4e0e8")).toBeTruthy();
    expect(container.querySelectorAll("details[open]")).toHaveLength(0);
  });

  it("shows nothing without threads", () => {
    const { container } = render(<ThreadList threads={[]} />);
    expect(container.textContent).toBe("");
  });
});
