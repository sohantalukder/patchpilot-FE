import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { AttachedFiles, fileStateText } from "./event-extra";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  URL.createObjectURL = vi.fn(() => "blob:file");
  URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

const files = [
  { id: "f1", name: "sync.log", contentType: "text/plain", size: 1536, state: "ready" },
  { id: "f2", name: "state.json", contentType: "application/json", size: 5, state: "rejected" },
];

describe("AttachedFiles", () => {
  it("lists the files and downloads a ready one through the API", async () => {
    reply("GetAttachedFile", ok({ name: "sync.log", contentType: "text/plain", data: "ZmFpbGVk" }));
    renderWithClient(<AttachedFiles orgId="o1" appId="a1" event={{ files } as never} />);
    expect(screen.getByText("2 files")).toBeTruthy();
    expect(screen.getByText("text/plain · 1.5 KB")).toBeTruthy();
    expect(screen.getByText(`application/json · 5 B · ${fileStateText.rejected}`)).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Download sync.log" }));
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledOnce());
    expect(bodies.GetAttachedFile?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "f1" });
  });

  it("says when a download fails, and shows nothing without files", async () => {
    reply("GetAttachedFile", { status: 500, body: { code: "internal", message: "down" } });
    const { rerender } = renderWithClient(<AttachedFiles orgId="o1" appId="a1" event={{ files } as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Download sync.log" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    rerender(<AttachedFiles orgId="o1" appId="a1" event={{ files: [] } as never} />);
    expect(screen.queryByText("Attachments")).toBeNull();
  });
});
