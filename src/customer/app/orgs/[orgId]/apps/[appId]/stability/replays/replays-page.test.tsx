import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { ReplaysPage } from "./replays-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ReplaysPage", () => {
  it("lists recorded sessions with their length and errors", async () => {
    const now = Math.floor(Date.now() / 1000) * 1000;
    const iso = (ms: number) => new Date(ms).toISOString().replace(".000", "");
    reply("ListReplays", ok({ replays: [{ sessionId: "s1", firstSegmentTime: iso(now - 90_000), lastSegmentTime: iso(now), segments: 4, errors: 2, appVersion: "4.2.0", appBuild: "412", platform: "android" }] }));
    const { container } = renderWithClient(<ReplaysPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("2:00")).toBeTruthy();
    expect(container.querySelector('a[href="/orgs/o1/apps/a1/stability/replays/s1"]')).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("says how to turn replay on when nothing was recorded", async () => {
    reply("ListReplays", ok({ replays: [] }));
    renderWithClient(<ReplaysPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No recorded sessions yet.")).toBeTruthy();
  });
});
