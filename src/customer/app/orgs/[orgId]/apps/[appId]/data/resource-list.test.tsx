import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ResourceList } from "./resource-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

const puts: string[] = [];
beforeEach(() => {
  resetApi();
  puts.length = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    puts.push(url);
    return new Response(null, { status: url.includes("refuse") ? 403 : 200 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const resource = (status: string, extra = {}) => ({ id: `r-${status}`, contentType: "application/json", sha256: "ab".repeat(32), sizeBytes: "2048", status, createTime: "2026-12-26T10:00:00Z", ...extra });
const pick = (...files: File[]) => fireEvent.change(screen.getByLabelText("Choose files"), { target: { files } });

describe("ResourceList", () => {
  it("lists each resource's type, size and state in words", async () => {
    reply("ListResources", ok({ resources: [resource("verified"), resource("awaiting_upload"), resource("rejected", { rejectReason: "not valid JSON" })] }));
    renderWithClient(<ResourceList orgId="o1" appId="a1" canWrite={false} />);
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Ready")).toBeTruthy();
    expect(within(table).getByText("Pending upload")).toBeTruthy();
    expect(within(table).getByText("Rejected")).toBeTruthy();
    expect(within(table).getByText("not valid JSON")).toBeTruthy();
    expect(within(table).getAllByText("2 KB")).toHaveLength(3);
    expect(screen.queryByLabelText("Choose files")).toBeNull();
  });

  it("declares, uploads and completes each file, and refuses types a revision can't carry", async () => {
    reply("ListResources", ok({}));
    reply("CreateResourceUpload", ok({ resource: { id: "res1" }, upload: { url: "https://storage.test/put", headers: { "Content-Length": "2", "Content-Type": "application/json" } } }));
    reply("CompleteResourceUpload", ok({ resource: { id: "res1", status: "verifying" } }));
    renderWithClient(<ResourceList orgId="o1" appId="a1" canWrite />);
    expect(await screen.findByText("No resources yet.")).toBeTruthy();
    pick(new File(["{}"], "strings.json"), new File(["x"], "tool.sh"));
    expect(screen.getByText(/Not added: tool.sh isn't JSON, text, PNG, JPEG, WebP or SVG/)).toBeTruthy();
    expect(screen.getByText("Ready to send")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(await screen.findByText("Checking…")).toBeTruthy();
    expect(bodies.CreateResourceUpload?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", fileName: "strings.json", contentType: "application/json", sizeBytes: "2" });
    expect((bodies.CreateResourceUpload?.[0] as { sha256: string }).sha256).toBe("44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a");
    expect(puts).toEqual(["https://storage.test/put"]);
    expect(bodies.CompleteResourceUpload?.[0]).toEqual({ organizationId: "o1", appId: "a1", resourceId: "res1" });
  });

  it("skips the upload for bytes already verified, and reports a refused PUT", async () => {
    reply("ListResources", ok({}));
    reply(
      "CreateResourceUpload",
      ok({ resource: { id: "same", status: "verified" } }),
      ok({ resource: { id: "res2" }, upload: { url: "https://storage.test/refuse", headers: {} } }),
    );
    renderWithClient(<ResourceList orgId="o1" appId="a1" canWrite />);
    await screen.findByText("No resources yet.");
    pick(new File(["{}"], "a.json"), new File(["hi"], "b.txt"));
    fireEvent.click(screen.getByRole("button", { name: "Upload 2 files" }));
    expect(await screen.findByText("b.txt: the upload didn't go through; try again")).toBeTruthy();
    expect(screen.getByText("Attached")).toBeTruthy();
    expect(calls.filter((c) => c === "CompleteResourceUpload")).toHaveLength(0);
  });
});
