import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi, unavailable } from "../../../../test-utils";
import { UpdateList } from "./update-list";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("UpdateList", () => {
  it("lists updates with their status and links to each one", async () => {
    reply("ListUpdates", ok({
      updates: [
        { id: "0190a000-0000-7000-8000-000000000201", number: 2, platform: "PLATFORM_ANDROID", status: "UPDATE_STATUS_SIGNED", artifactCount: 3, rootVersion: "1", createdByToken: true, createTime: "2026-12-25T10:00:00Z" },
        { id: "0190a000-0000-7000-8000-000000000202", number: 1, platform: "PLATFORM_IOS", status: "UPDATE_STATUS_DRAFT", artifactCount: 1, createTime: "2026-12-25T11:00:00Z" },
      ],
    }));
    renderWithClient(<UpdateList orgId="o1" appId="a1" />);
    const table = await screen.findByRole("table");
    expect(table.textContent).not.toContain("0190a000"); // IDs stay off screen
    expect(within(table).getByText("Signed")).toBeTruthy();
    expect(within(table).getByText("Draft")).toBeTruthy();
    const link = within(table).getByRole("link", { name: "Update #2" });
    expect(link.getAttribute("href")).toBe("/orgs/o1/apps/a1/updates/0190a000-0000-7000-8000-000000000201");
    expect(within(table).getByText(/· CLI/)).toBeTruthy();
  });

  it("explains how the CLI creates the first update", async () => {
    reply("ListUpdates", ok({}));
    renderWithClient(<UpdateList orgId="o1" appId="a1" />);
    expect(await screen.findByText("No updates yet.")).toBeTruthy();
    expect(screen.getByText(/patchpilot update create/)).toBeTruthy();
  });

  it("shows a retryable error without raw text", async () => {
    reply("ListUpdates", unavailable);
    renderWithClient(<UpdateList orgId="o1" appId="a1" />);
    expect(await screen.findByText("We couldn't load the updates.")).toBeTruthy();
    expect(screen.queryByText(/10\.0\.0\.5/)).toBeNull();
  });

  it("pages with the API's token and searches once typing stops", async () => {
    const up = (n: number) => ({ id: `u${n}`, number: n, platform: "PLATFORM_ANDROID", status: "UPDATE_STATUS_SIGNED", createTime: "2026-12-25T10:00:00Z" });
    reply("ListUpdates", ok({ updates: [up(2)], nextPageToken: "t2" }), ok({ updates: [up(1)] }), ok({}));
    renderWithClient(<UpdateList orgId="o1" appId="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2")).toBeTruthy();
    expect(bodies.ListUpdates?.[1]).toMatchObject({ pageToken: "t2", pageSize: 50 });

    const box = screen.getByLabelText("Search updates");
    fireEvent.change(box, { target: { value: "s" } });
    fireEvent.change(box, { target: { value: "signed" } });
    expect(await screen.findByText("Nothing matches.")).toBeTruthy();
    await waitFor(() => expect(bodies.ListUpdates?.at(-1)).toMatchObject({ search: "signed" }));
    expect(bodies.ListUpdates?.some((b) => (b as { search?: string }).search === "s")).toBe(false);
    expect(bodies.ListUpdates?.at(-1)).not.toHaveProperty("pageToken", "t2");
  });
});
