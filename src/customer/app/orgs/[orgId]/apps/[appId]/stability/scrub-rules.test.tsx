import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ScrubRules } from "./scrub-rules";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ScrubRules", () => {
  it("saves the rules and shows a refused line", async () => {
    reply("GetScrubRules", ok({ rules: "key: email" }));
    reply("SetScrubRules", refused("invalid_argument", "line 1: a rule is text: <pattern> or key: <name>"), ok({ rules: "text: order-????" }));
    renderWithClient(<ScrubRules orgId="o1" appId="a1" canEdit />);
    const box = await screen.findByRole("textbox", { name: "Rules" });
    expect((box as HTMLTextAreaElement).value).toBe("key: email");
    fireEvent.change(box, { target: { value: "hide: x" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rules" }));
    expect(await screen.findByText(/line 1: a rule is text: <pattern> or key: <name>/i)).toBeTruthy();
    fireEvent.change(box, { target: { value: "text: order-????" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rules" }));
    await waitFor(() => expect(bodies.SetScrubRules?.[1]).toEqual({ organizationId: "o1", appId: "a1", rules: "text: order-????" }));
  });

  it("is read-only for people who can't change it", async () => {
    reply("GetScrubRules", ok({ rules: "" }));
    renderWithClient(<ScrubRules orgId="o1" appId="a1" canEdit={false} />);
    expect((await screen.findByRole("textbox", { name: "Rules" })).hasAttribute("readonly")).toBe(true);
    expect(screen.getByText("Owners and admins change these rules.")).toBeTruthy();
  });
});
