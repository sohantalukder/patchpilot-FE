import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { type PlatformTab, PlatformTabs } from "./platform-tabs";

const tabs: PlatformTab[] = [
  { id: "one", label: "One", icon: null, content: <p>First panel</p> },
  { id: "two", label: "Two", icon: null, content: <p>Second panel</p> },
  { id: "three", label: "Three", icon: null, content: <p>Third panel</p> },
];

const panel = (text: string) => screen.getByText(text).closest("[id]") as HTMLElement;

describe("PlatformTabs", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("server-renders every panel and no tab list, so the content works without JavaScript", () => {
    const html = renderToString(<PlatformTabs label="Platforms" tabs={tabs} />);
    for (const t of ["First panel", "Second panel", "Third panel"]) expect(html).toContain(t);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain("hidden");
  });

  it("shows one labelled panel at a time once hydrated", () => {
    render(<PlatformTabs label="Platforms" tabs={tabs} />);
    expect(screen.getByRole("tablist", { name: "Platforms" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "One" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel", { name: "One" }).textContent).toBe("First panel");
    expect(panel("Second panel").hidden).toBe(true);
  });

  it("moves with arrow keys, Home and End, wrapping at the ends", () => {
    render(<PlatformTabs label="Platforms" tabs={tabs} />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    fireEvent.keyDown(tab("One"), { key: "ArrowLeft" });
    expect(tab("Three").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab("Three"));
    fireEvent.keyDown(tab("Three"), { key: "ArrowRight" });
    expect(tab("One").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("One"), { key: "End" });
    expect(tab("Three").tabIndex).toBe(0);
    expect(tab("One").tabIndex).toBe(-1);
    fireEvent.keyDown(tab("Three"), { key: "Home" });
    expect(panel("First panel").hidden).toBe(false);
  });

  it("opens the tab a link points at, and switches on click", () => {
    window.location.hash = "#two";
    render(<PlatformTabs label="Platforms" tabs={tabs} />);
    expect(panel("Second panel").hidden).toBe(false);
    fireEvent.click(screen.getByRole("tab", { name: "Three" }));
    expect(panel("Third panel").hidden).toBe(false);
    expect(panel("Second panel").hidden).toBe(true);
  });
});
