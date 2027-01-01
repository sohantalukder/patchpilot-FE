import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { ReleaseCommits } from "./release-commits";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ReleaseCommits", () => {
  it("lists the newest build's commits for the version", async () => {
    reply("GetReleaseCommits", ok({ platform: "android", appBuild: "412", commits: [{ sha: "a".repeat(40), subject: "Retry submit", author: "Dana Lee", files: ["lib/a.dart", "lib/b.dart"] }] }));
    renderWithClient(<ReleaseCommits orgId="o1" appId="a1" version="4.2.0" />);
    expect(await screen.findByText("Retry submit")).toBeTruthy();
    expect(screen.getByText("Build 412 (Android), 1 commit")).toBeTruthy();
    expect(screen.getByText("2 files")).toBeTruthy();
    expect(bodies.GetReleaseCommits?.[0]).toEqual({ organizationId: "o1", appId: "a1", appVersion: "4.2.0" });
  });

  it("says how to upload them when there are none", async () => {
    reply("GetReleaseCommits", refused("not_found", "no commits were uploaded for this version"));
    renderWithClient(<ReleaseCommits orgId="o1" appId="a1" version="4.2.0" />);
    expect(await screen.findByText(/No commits were uploaded for this version/)).toBeTruthy();
  });
});
