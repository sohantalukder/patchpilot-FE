import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { DeleteAppDialog } from "./delete-app-dialog";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("DeleteAppDialog", () => {
  it("deletes only after the exact name is typed", async () => {
    reply("DeleteApp", ok({ deleteTime: "2027-01-29T00:00:00Z" }));
    const deleted: string[] = [];
    renderWithClient(<DeleteAppDialog orgId="o1" app={{ id: "a1", name: "Shop" } as App} open onOpenChange={() => undefined} onDeleted={() => deleted.push("a1")} />);
    const confirm = screen.getByRole("button", { name: "Delete app" }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("Type Shop to confirm"), { target: { value: "shop" } });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type Shop to confirm"), { target: { value: "Shop" } });
    fireEvent.click(confirm);
    await vi.waitFor(() => expect(deleted).toEqual(["a1"]));
    expect(bodies.DeleteApp?.[0]).toEqual({ organizationId: "o1", appId: "a1", confirmName: "Shop" });
  });
});
