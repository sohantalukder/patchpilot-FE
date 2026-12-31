import type { Screenshot } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { ScreenshotPanel, screenshotStateText } from "./screenshot-panel";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const shot = (state: string) =>
  ({ id: "s1", width: 590, height: 1280, state, masks: [{ x: 59, y: 128, w: 295, h: 64, kind: "text" }] }) as unknown as Screenshot;

describe("ScreenshotPanel", () => {
  it("fetches a ready screenshot as bytes and draws the outline on demand", async () => {
    reply("GetScreenshot", ok({ jpeg: "/9j/4A==" }));
    renderWithClient(<ScreenshotPanel orgId="o1" appId="a1" screenshot={shot("ready")} />);
    const img = await screen.findByRole("img");
    expect(img.getAttribute("src")).toBe("data:image/jpeg;base64,/9j/4A==");
    expect(bodies.GetScreenshot?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "s1" });
    expect(screen.queryByRole("list", { name: "View outline" })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Show view outline" }));
    const box = screen.getByRole("listitem");
    expect(box.getAttribute("title")).toBe("Text");
    expect(box.style.left).toBe("10%");
    expect(box.style.width).toBe("50%");
  });

  it("explains a screenshot it can't show, without asking for it", async () => {
    renderWithClient(<ScreenshotPanel orgId="o1" appId="a1" screenshot={shot("waiting")} />);
    expect(screen.getByText(screenshotStateText.waiting ?? "")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await waitFor(() => expect(bodies.GetScreenshot).toBeUndefined());
  });

  it("offers a retry when the image fails to load", async () => {
    reply("GetScreenshot", { status: 500, body: { code: "internal", message: "down" } });
    renderWithClient(<ScreenshotPanel orgId="o1" appId="a1" screenshot={shot("ready")} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
