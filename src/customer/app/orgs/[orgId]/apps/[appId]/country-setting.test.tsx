import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { CountrySetting } from "./country-setting";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const app = { id: "a1", name: "Shop", recordCountry: true } as App;

describe("CountrySetting", () => {
  it("shows the setting as text to roles that can't change it", () => {
    renderWithClient(<CountrySetting orgId="o1" app={app} canEdit={false} />);
    expect(screen.getByText("Recording country is on.")).toBeTruthy();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("turns country off and shows the API's refusal", async () => {
    reply("SetAppCountry", { status: 403, body: { code: "permission_denied", message: "permission denied" } });
    renderWithClient(<CountrySetting orgId="o1" app={app} canEdit />);
    const toggle = screen.getByRole("switch", { name: "Record country" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle);
    expect(await screen.findByText("Only owners and admins change this.")).toBeTruthy();
    expect(bodies.SetAppCountry?.[0]).toEqual({ organizationId: "o1", appId: "a1" });
  });

  it("sends the new setting", async () => {
    reply("SetAppCountry", ok({ app: { ...app, recordCountry: false } }));
    renderWithClient(<CountrySetting orgId="o1" app={{ ...app, recordCountry: false }} canEdit />);
    fireEvent.click(screen.getByRole("switch", { name: "Record country" }));
    await vi.waitFor(() => expect(bodies.SetAppCountry?.[0]).toEqual({ organizationId: "o1", appId: "a1", recordCountry: true }));
  });
});
