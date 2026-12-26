import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Framework, Platform, type App } from "@patchpilot/api/customer";
import { afterEach, describe, expect, it } from "vitest";

import { DataSetup } from "./data-setup";

afterEach(cleanup);

const app = (platforms: Platform[]) => ({ slug: "shop", framework: Framework.FLUTTER, platforms: platforms.map((platform) => ({ platform })) }) as unknown as App;

describe("DataSetup", () => {
  it("has a tab per platform and switches the commands", () => {
    render(<DataSetup app={app([Platform.ANDROID, Platform.IOS])} />);
    expect(screen.getByRole("tab", { name: "Android" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/--platform android --delivery-url/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "iOS" }));
    expect(screen.getByText(/--platform ios --delivery-url/)).toBeTruthy();
    expect(screen.queryByText(/--platform android --delivery-url/)).toBeNull();
  });

  it("moves between platforms with the arrow keys", () => {
    render(<DataSetup app={app([Platform.ANDROID, Platform.IOS])} />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "Android" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "iOS" }).getAttribute("aria-selected")).toBe("true");
  });

  it("shows no tabs for a single-platform app", () => {
    render(<DataSetup app={app([Platform.IOS])} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByText(/--platform ios --delivery-url/)).toBeTruthy();
  });
});
