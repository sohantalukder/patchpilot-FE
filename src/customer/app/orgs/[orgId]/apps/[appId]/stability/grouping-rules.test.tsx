import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { GroupingRules } from "./grouping-rules";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("GroupingRules", () => {
  it("saves edited rules and shows the line the API refused", async () => {
    reply("GetGroupingRules", ok({ rules: "type:A -> a\n" }));
    reply("SetGroupingRules", refused("invalid_argument", "line 2: a frame rule ends with +app or -app"), ok({ rules: "type:A -> a\nmodule:x +app" }));
    renderWithClient(<GroupingRules orgId="o1" appId="a1" canEdit />);
    const box = await screen.findByLabelText("Rules");
    expect((screen.getByRole("button", { name: "Save rules" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(box, { target: { value: "type:A -> a\nmodule:x" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rules" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Line 2");
    fireEvent.change(box, { target: { value: "type:A -> a\nmodule:x +app" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rules" }));
    await waitFor(() => expect(bodies.SetGroupingRules?.[1]).toEqual({ organizationId: "o1", appId: "a1", rules: "type:A -> a\nmodule:x +app" }));
  });

  it("is read-only for members who can't change it", async () => {
    reply("GetGroupingRules", ok({ rules: "type:A -> a" }));
    renderWithClient(<GroupingRules orgId="o1" appId="a1" canEdit={false} />);
    expect(((await screen.findByLabelText("Rules")) as HTMLTextAreaElement).readOnly).toBe(true);
    expect(screen.queryByRole("button", { name: "Save rules" })).toBeNull();
  });
});
