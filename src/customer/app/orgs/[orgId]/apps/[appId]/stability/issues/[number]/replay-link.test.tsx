import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { ReplayLink } from "./replay-link";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ReplayLink", () => {
  it("links to the replay at the error's moment when the session was recorded", async () => {
    reply("GetReplay", ok({ segments: [{ id: "g0", segment: 0, frameTimes: [0] }], errors: [] }));
    renderWithClient(<ReplayLink orgId="o1" appId="a1" sessionId="s1" time={timestampFromMs(Date.UTC(2027, 0, 1))} />);
    const link = await screen.findByRole("link", { name: /Watch the session replay/ });
    expect(link.getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/replays/s1?at=2027-01-01T00%3A00%3A00.000Z");
  });

  it("shows nothing for a session that wasn't recorded", async () => {
    reply("GetReplay", refused("not_found", "no replay"));
    const { container } = renderWithClient(<ReplayLink orgId="o1" appId="a1" sessionId="s1" />);
    await new Promise((r) => setTimeout(r, 50));
    expect(container.textContent).toBe("");
  });
});
