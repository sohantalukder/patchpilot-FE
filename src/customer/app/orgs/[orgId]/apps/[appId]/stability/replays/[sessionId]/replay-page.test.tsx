import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { ReplayPage } from "./replay-page";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const segments = [
  { id: "g0", segment: 0, time: "1970-01-01T00:00:30Z", frameTimes: [29_000, 10_000] },
  { id: "g1", segment: 1, time: "1970-01-01T00:01:00Z", frameTimes: [5_000] },
];

describe("ReplayPage", () => {
  it("opens at the error's moment, fetches that segment's frames and lists the errors", async () => {
    reply("GetReplay", ok({ segments, errors: [{ time: "1970-01-01T00:00:56Z", number: 8, type: "CheckoutError" }] }));
    reply("GetReplayFrames", ok({ jpegs: ["/9j/4A=="] }));
    renderWithClient(<ReplayPage orgId="o1" appId="a1" sessionId="s1" at={56_000} />);
    expect(await screen.findByRole("link", { name: "#8 CheckoutError" })).toBeTruthy();
    await waitFor(() => expect(bodies.GetReplayFrames?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "g1" }));
    expect((screen.getByRole("slider", { name: "Position in the session" }) as HTMLInputElement).value).toBe("2");
    fireEvent.change(screen.getByRole("slider", { name: "Position in the session" }), { target: { value: "0" } });
    await waitFor(() => expect(bodies.GetReplayFrames?.some((b) => (b as { id: string }).id === "g0")).toBe(true));
    expect(await screen.findByRole("img")).toBeTruthy();
  });

  it("says when a session wasn't recorded", async () => {
    reply("GetReplay", refused("not_found", "no replay of this session is stored"));
    renderWithClient(<ReplayPage orgId="o1" appId="a1" sessionId="s1" />);
    expect(await screen.findByText("This session wasn't recorded.")).toBeTruthy();
  });
});
