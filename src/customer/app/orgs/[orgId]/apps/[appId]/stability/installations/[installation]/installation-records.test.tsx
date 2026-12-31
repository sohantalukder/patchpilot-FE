import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi, unavailable } from "../../../../../../../test-utils";
import { InstallationRecords } from "./installation-records";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const id = "0123456789abcdef";
const entries = [
  { time: "2026-12-31T09:05:00Z", kind: "error", sessionId: "s2", title: "TypeError", text: "<img src=x>", issueNumber: 12, appVersion: "2.4.1" },
  { time: "2026-12-31T09:04:00Z", kind: "log", sessionId: "s2", title: "warn", text: "cart empty" },
  { time: "2026-12-31T09:00:00Z", kind: "session", sessionId: "s2", title: "started" },
  { time: "2026-12-30T09:00:00Z", kind: "session", sessionId: "s1", title: "crashed" },
];

const as = (role: string) => reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: role }] }));

describe("InstallationRecords", () => {
  it("groups the records by session, links errors to their issue and keeps text inert", async () => {
    as("ROLE_VIEWER");
    reply("GetInstallationRecords", ok({ entries }));
    const { container } = renderWithClient(<InstallationRecords orgId="o1" appId="a1" installation={id} />);
    const session = await screen.findByRole("region", { name: "Session s2" });
    expect(within(session).getByRole("link", { name: "Issue #12" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/12");
    expect(within(session).getByText("warn")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Session s1" })).toBeTruthy();
    expect(screen.getByText("<img src=x>")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    expect(bodies.GetInstallationRecords?.[0]).toEqual({ organizationId: "o1", appId: "a1", installation: id });
    expect(screen.queryByRole("button", { name: "Delete records" })).toBeNull();
  });

  it("lets an admin delete the records after confirming", async () => {
    as("ROLE_ADMIN");
    reply("GetInstallationRecords", ok({ entries }));
    reply("DeleteInstallationRecords", ok({}));
    renderWithClient(<InstallationRecords orgId="o1" appId="a1" installation={id} />);
    expect(await screen.findByText(/counts already added to issues stay/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Delete records" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this installation's records" }));
    expect(await screen.findByText(/Deletion requested/)).toBeTruthy();
    expect(bodies.DeleteInstallationRecords?.[0]).toEqual({ organizationId: "o1", appId: "a1", installation: id });
  });

  it("shows the empty, missing and failed states", async () => {
    as("ROLE_VIEWER");
    reply("GetInstallationRecords", ok({ entries: [] }));
    renderWithClient(<InstallationRecords orgId="o1" appId="a1" installation={id} />);
    expect(await screen.findByText("No records stored.")).toBeTruthy();
    cleanup();
    reply("GetInstallationRecords", refused("invalid_argument", "installation is 16 hexadecimal characters"));
    renderWithClient(<InstallationRecords orgId="o1" appId="a1" installation="nope" />);
    expect(await screen.findByText("Installation not found.")).toBeTruthy();
    cleanup();
    reply("GetInstallationRecords", unavailable);
    renderWithClient(<InstallationRecords orgId="o1" appId="a1" installation={id} />);
    expect(await screen.findByText("We couldn't load this installation's records.")).toBeTruthy();
  });
});
