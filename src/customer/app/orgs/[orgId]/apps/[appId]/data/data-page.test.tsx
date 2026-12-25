import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { DataPage } from "./data-page";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

const flags = JSON.stringify([{ key: "dark_mode", variants: { on: { type: "bool", value: true }, off: { type: "bool", value: false } }, default: "off", seed: "seed-dark-mode-001", rules: [] }]);

beforeEach(() => {
  resetApi();
  reply("ListSchemas", ok({}));
  reply("ListResources", ok({}));
  reply("ListRevisions", ok({ revisions: [{ number: 7, platform: "PLATFORM_ANDROID", schema: { name: "app-config", major: 1 }, status: "DATA_REVISION_STATUS_SIGNED" }] }));
  reply("GetRevision", ok({ revision: { number: 7 }, flagsJson: flags }));
  reply("GetApp", ok({ app: { id: "a1", platforms: [] } }));
});
afterEach(cleanup);

const as = (role: string) => reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole: role } }));

describe("DataPage", () => {
  it("switches tabs in place, keeping the address in step, and starts flags from the latest revision", async () => {
    as("ROLE_DEVELOPER");
    reply("ListSchemas", ok({ schemas: [{ name: "app-config", major: 1, keysJson: "[]" }] }));
    renderWithClient(<DataPage orgId="o1" appId="a1" tab="config" />);
    expect((await screen.findByRole("tab", { name: "Config" })).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByText(/You can view data but not change it/)).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Flags" }));
    expect(window.location.search).toBe("?tab=flags");
    expect(await screen.findByDisplayValue("dark_mode")).toBeTruthy();
    expect(screen.getByText(/Starting from Revision #7/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Flag key"), { target: { value: "night_mode" } });
    fireEvent.keyDown(screen.getByRole("tab", { name: /Flags/ }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Resources" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: "Revisions" }));
    expect(await screen.findByText(/1 flag from the Flags tab: night_mode\./)).toBeTruthy();
  });

  it("is read-only for a member without data.write", async () => {
    as("ROLE_QA");
    renderWithClient(<DataPage orgId="o1" appId="a1" tab="revisions" />);
    expect(await screen.findByText(/You can view data but not change it/)).toBeTruthy();
    expect(screen.queryByRole("form", { name: "New revision" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Flags" }));
    expect(screen.getByRole("heading", { name: "Flags" })).toBeTruthy();
    expect(await screen.findByDisplayValue("dark_mode")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add flag" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Config" }));
    expect(await screen.findByText(/An owner, admin or developer can create one/)).toBeTruthy();
  });
});
