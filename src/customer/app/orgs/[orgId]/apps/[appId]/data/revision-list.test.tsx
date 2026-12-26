import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { RevisionList } from "./revision-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const schema = { name: "app-config", major: 2 };

describe("RevisionList", () => {
  it("shows a draft waiting for its signature with the sign command, and a signed one with the deploy command", async () => {
    reply("ListRevisions", ok({
      revisions: [
        { number: 5, platform: "PLATFORM_ANDROID", schema, status: "DATA_REVISION_STATUS_DRAFT", createTime: "2026-12-26T10:00:00Z", createdByToken: true },
        { number: 4, platform: "PLATFORM_IOS", schema, status: "DATA_REVISION_STATUS_SIGNED", createTime: "2026-12-25T10:00:00Z", signTime: "2026-12-25T11:00:00Z", signerKeyIds: ["k1"] },
      ],
    }));
    renderWithClient(<RevisionList orgId="o1" appId="a1" search="" />);
    const [draft, signed] = (await screen.findAllByRole("listitem")) as [HTMLElement, HTMLElement];
    expect(within(draft).getByText("Revision #5")).toBeTruthy();
    expect(within(draft).getByText("Waiting for signature")).toBeTruthy();
    expect(within(draft).getByText("app-config@2 · Android")).toBeTruthy();
    expect(within(draft).getByText("patchpilot data sign 5 --key <content key>")).toBeTruthy();
    expect(draft.querySelector("details")?.open).toBe(true);
    expect(within(signed).getByText("Signed")).toBeTruthy();
    expect(within(signed).getByText(/by 1 content key/)).toBeTruthy();
    expect(within(signed).getByText("patchpilot deploy create --track data --revision 4 --schema app-config@2 --channel <channel> --max-percent <percent>")).toBeTruthy();
    expect(within(signed).getByRole("link", { name: "Deployments" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/deployments");
    expect(signed.querySelector("details")?.open).toBe(false);
  });

  it("explains revisions when there are none", async () => {
    reply("ListRevisions", ok({}));
    renderWithClient(<RevisionList orgId="o1" appId="a1" search="" />);
    expect(await screen.findByText("No revisions yet.")).toBeTruthy();
  });
});
