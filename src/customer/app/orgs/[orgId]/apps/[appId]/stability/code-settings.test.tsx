import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { CodeSettings } from "./code-settings";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const saved = { codeMappings: "lib/ => https://github.com/acme/shop main", ownershipRules: "", trackers: "", autoAssign: false, mappings: [], trackerList: [] };

describe("CodeSettings", () => {
  it("saves the texts and auto-assign, and shows a refused line", async () => {
    reply("GetCodeSettings", ok(saved));
    reply("SetCodeSettings", refused("invalid_argument", "ownership rules, line 1: x@y.example is not a member"), ok({ ...saved, autoAssign: true }));
    renderWithClient(<CodeSettings orgId="o1" appId="a1" canEdit />);
    const rules = await screen.findByRole("textbox", { name: "Ownership rules" });
    expect((screen.getByRole("textbox", { name: "Code mappings" }) as HTMLTextAreaElement).value).toBe(saved.codeMappings);
    fireEvent.change(rules, { target: { value: "path:lib/** x@y.example" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Assign new issues to their owner" }));
    fireEvent.click(screen.getByRole("button", { name: "Save code links" }));
    expect(await screen.findByText(/is not a member/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save code links" }));
    await waitFor(() =>
      expect(bodies.SetCodeSettings?.[1]).toEqual({ organizationId: "o1", appId: "a1", codeMappings: saved.codeMappings, ownershipRules: "path:lib/** x@y.example", autoAssign: true }),
    );
  });

  it("is read-only for people who can't change it", async () => {
    reply("GetCodeSettings", ok(saved));
    renderWithClient(<CodeSettings orgId="o1" appId="a1" canEdit={false} />);
    expect((await screen.findByRole("textbox", { name: "Trackers" })).hasAttribute("readonly")).toBe(true);
    expect((screen.getByRole("checkbox") as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText("Owners and admins change these settings.")).toBeTruthy();
  });
});
