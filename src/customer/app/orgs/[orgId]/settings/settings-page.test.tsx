import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { SettingsPage } from "./settings-page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));
vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const plan = { code: "team", name: "Team", seats: 10, maxApps: 5, monthlyActivations: 50000, retentionDays: 90 };

function signedInAs(myRole: string) {
  reply("GetMe", ok({ identityId: "i1" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("ListMembers", ok({ members: [{ id: "m1" }, { id: "m2" }, { id: "m3" }] }));
  reply("ListApps", ok({ apps: [{ id: "a1" }] }));
  reply("GetUsage", ok({ plan, activationsUsed: "1234" }));
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole }, { id: "o2", name: "Globex", myRole: "ROLE_VIEWER" }] }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings">
      <SettingsPage orgId="o1" />
    </SessionGate>,
  );
}

describe("SettingsPage", () => {
  it("shows owners the organization, its plan use, and lets them rename it", async () => {
    signedInAs("ROLE_OWNER");
    const rename = await screen.findByRole("region", { name: "Display name" });
    expect((within(rename).getByLabelText("Organization name") as HTMLInputElement).value).toBe("Acme");
    expect(screen.getByRole("button", { name: "Save name" })).toBeTruthy();
    expect(await screen.findByText("10 seats on your plan")).toBeTruthy();
    expect(screen.getByText("1,234")).toBeTruthy();
    expect(screen.getByText("90 days")).toBeTruthy();
  });

  it("lists your organizations with a way to switch, and offers a new one, even to a developer", async () => {
    signedInAs("ROLE_DEVELOPER");
    const list = await screen.findByRole("list", { name: "Your organizations" });
    expect(within(list).getByText("Current")).toBeTruthy();
    expect(within(list).getByRole("link", { name: "Switch to Globex" }).getAttribute("href")).toBe("/orgs/o2");
    expect(screen.queryByRole("button", { name: "Save name" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete organization…" })).toBeNull();
    expect(screen.getByRole("button", { name: "Create organization" })).toBeTruthy();
  });
});
