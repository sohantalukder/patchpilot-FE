import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ConsoleShell } from "./console-shell";

afterEach(cleanup);

describe("ConsoleShell", () => {
  it("marks staff consoles visibly", () => {
    render(<ConsoleShell surface="Staff console" tone="staff">x</ConsoleShell>);
    expect(screen.getByText("Staff only")).toBeTruthy();
  });

  it("does not mark customer consoles as staff", () => {
    render(<ConsoleShell surface="Customer console" tone="customer">x</ConsoleShell>);
    expect(screen.queryByText("Staff only")).toBeNull();
  });

  it("offers a skip link to the main region", () => {
    render(<ConsoleShell surface="Customer console" tone="customer">content</ConsoleShell>);
    expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe("#main");
    expect(screen.getByRole("main").id).toBe("main");
  });
});
