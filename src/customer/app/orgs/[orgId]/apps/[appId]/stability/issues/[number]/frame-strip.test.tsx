import type { Frames } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { beforeLabel, FrameStrip, framesStateText } from "./frame-strip";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const frames = (state: string) =>
  ({ id: "f1", state, items: [{ msBefore: 12400, width: 216, height: 480 }, { msBefore: 3000, width: 216, height: 480 }, { msBefore: 200, width: 216, height: 480 }] }) as unknown as Frames;

describe("FrameStrip", () => {
  it("shows the newest frame first and steps back through older ones", async () => {
    reply("GetFrames", ok({ jpegs: ["/9j/AQ==", "/9j/Ag==", "/9j/Aw=="] }));
    renderWithClient(<FrameStrip orgId="o1" appId="a1" frames={frames("ready")} />);
    expect(await screen.findByText("Frame 3 of 3, at the error")).toBeTruthy();
    expect(bodies.GetFrames?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "f1" });
    expect(screen.getByRole("button", { name: "Newer" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Older" }));
    expect(screen.getByText("Frame 2 of 3, 3 s before")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show the frame 12 s before" }));
    expect(screen.getByText("Frame 1 of 3, 12 s before")).toBeTruthy();
    expect(screen.getByRole("img", { name: "The app's screen 12 s before the error, masked" }).getAttribute("src")).toBe("data:image/jpeg;base64,/9j/AQ==");
  });

  it("explains frames it can't show, without asking for them", () => {
    renderWithClient(<FrameStrip orgId="o1" appId="a1" frames={frames("rejected")} />);
    expect(screen.getByText(framesStateText.rejected ?? "")).toBeTruthy();
    expect(bodies.GetFrames).toBeUndefined();
  });

  it("labels time before the error", () => {
    expect(beforeLabel(0)).toBe("at the error");
    expect(beforeLabel(29600)).toBe("30 s before");
  });
});
