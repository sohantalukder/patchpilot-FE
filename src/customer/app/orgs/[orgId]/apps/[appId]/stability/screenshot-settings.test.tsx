import type { MonitoringSetup } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ScreenshotSettings } from "./screenshot-settings";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const setup = (captureScreenshot: boolean) => ({ monitoring: "on", captureScreenshot }) as unknown as MonitoringSetup;

describe("ScreenshotSettings", () => {
  it("turns screenshots on", async () => {
    reply("SetScreenshotCapture", ok({ monitoring: "on", captureScreenshot: true }));
    renderWithClient(<ScreenshotSettings orgId="o1" appId="a1" setup={setup(false)} canEdit />);
    expect(screen.getByText("Screenshots are off.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Turn screenshots on" }));
    await screen.findByRole("button", { name: "Turn screenshots on" });
    expect(bodies.SetScreenshotCapture?.[0]).toEqual({ organizationId: "o1", appId: "a1", enabled: true });
  });

  it("turns frames on", async () => {
    reply("SetVideoCapture", ok({ monitoring: "on", captureVideo: true }));
    renderWithClient(<ScreenshotSettings orgId="o1" appId="a1" setup={setup(true)} canEdit />);
    expect(screen.getByText("Frames before errors are off.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Turn frames on" }));
    await screen.findByRole("button", { name: "Turn frames on" });
    expect(bodies.SetVideoCapture?.[0]).toEqual({ organizationId: "o1", appId: "a1", enabled: true });
  });

  it("purges only after the second press and says how many", async () => {
    reply("PurgeScreenshots", ok({ purged: "12" }));
    renderWithClient(<ScreenshotSettings orgId="o1" appId="a1" setup={setup(true)} canEdit />);
    fireEvent.click(screen.getByRole("button", { name: "Delete stored screenshots" }));
    expect(bodies.PurgeScreenshots).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Delete every screenshot and frame of this app" }));
    expect(await screen.findByText("12 screenshots and frame sets will be deleted within a minute.")).toBeTruthy();
  });

  it("shows the state without controls to other roles, and a refusal in words", async () => {
    renderWithClient(<ScreenshotSettings orgId="o1" appId="a1" setup={setup(true)} canEdit={false} />);
    expect(screen.getByText("Screenshots are on.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    reply("SetScreenshotCapture", { status: 403, body: { code: "permission_denied", message: "denied" } });
    renderWithClient(<ScreenshotSettings orgId="o1" appId="a1" setup={setup(true)} canEdit />);
    fireEvent.click(screen.getByRole("button", { name: "Turn screenshots off" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Only owners and admins change screenshots.");
  });
});
