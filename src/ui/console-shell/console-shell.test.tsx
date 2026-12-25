import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ConsoleShell, tabClass } from "./console-shell";

afterEach(cleanup);

describe("ConsoleShell", () => {
  it("marks staff consoles visibly", () => {
    render(<ConsoleShell tone="staff">x</ConsoleShell>);
    expect(screen.getByText("Staff")).toBeTruthy();
  });

  it("does not mark customer consoles as staff", () => {
    render(<ConsoleShell tone="customer">x</ConsoleShell>);
    expect(screen.queryByText("Staff")).toBeNull();
  });

  it("offers a skip link to the one main region", () => {
    render(<ConsoleShell tone="customer" sidebar={<a href="/x">Home</a>}>content</ConsoleShell>);
    expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe("#main");
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main").id).toBe("main");
  });

  it("renders section tabs in a labelled nav, and no frame while signed out", () => {
    const { rerender } = render(
      <ConsoleShell tone="customer" tabs={<a href="/a" className={tabClass(true)}>Apps</a>}>
        x
      </ConsoleShell>,
    );
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
    rerender(<ConsoleShell tone="staff" chrome={false}>x</ConsoleShell>);
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByText("Staff")).toBeNull();
  });
});
