import { Platform } from "@patchpilot/api/customer";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformTabs } from "./platform-tabs";

afterEach(cleanup);

describe("PlatformTabs", () => {
  it("switches panels by click and arrow keys", () => {
    render(<PlatformTabs platforms={[Platform.ANDROID, Platform.IOS]} id="t">{(p) => <p>panel {p === Platform.IOS ? "ios" : "android"}</p>}</PlatformTabs>);
    expect(screen.getByRole("tabpanel").textContent).toBe("panel android");
    fireEvent.click(screen.getByRole("tab", { name: "iOS" }));
    expect(screen.getByRole("tabpanel").textContent).toBe("panel ios");
    fireEvent.keyDown(screen.getByRole("tab", { name: "iOS" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Android" }).getAttribute("aria-selected")).toBe("true");
  });

  it("shows a single platform without tabs", () => {
    render(<PlatformTabs platforms={[Platform.IOS]} id="t">{() => <p>only</p>}</PlatformTabs>);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByText("only")).toBeTruthy();
  });
});
