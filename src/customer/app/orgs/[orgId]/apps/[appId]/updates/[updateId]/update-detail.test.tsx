import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { formatBytes, UpdateDetail } from "./update-detail";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(resetApi);
afterEach(cleanup);

const id = "0190a000-0000-7000-8000-000000000201";
const update = {
  id, platform: "PLATFORM_ANDROID", runtimeId: "0190a000-0000-7000-8000-000000000101", format: "rn-hermes-bundle-v1",
  manifestSha256: "c".repeat(64), artifactCount: 2, createTime: "2026-12-25T10:00:00Z",
};
const files = [
  { path: "assets/strings.json", artifactId: "ar2", kind: "asset", sha256: "b".repeat(64), sizeBytes: "17", status: "verified" },
  { path: "index.android.bundle", artifactId: "ar1", kind: "hermes_bundle", sha256: "a".repeat(64), sizeBytes: "2097152", status: "verified" },
];

describe("UpdateDetail", () => {
  it("shows a signed update's signature and each file's verification status", async () => {
    reply("GetApp", ok({ app: { id: "a1", name: "Shop", slug: "shop", platforms: [], channels: [{ id: "c1", name: "production", protected: true }] } }));
    reply("GetUpdate", ok({
      update: { ...update, status: "UPDATE_STATUS_SIGNED", rootVersion: "2", signerKeyIds: ["d".repeat(64)], signTime: "2026-12-25T10:05:00Z" },
      files,
    }));
    renderWithClient(<UpdateDetail orgId="o1" appId="a1" updateId={id} />);
    expect(await screen.findByText("Signed")).toBeTruthy();
    expect(screen.getByText(/Verified against root v2/)).toBeTruthy();
    expect(screen.getByText("d".repeat(64))).toBeTruthy();
    const table = screen.getByRole("table");
    expect(within(table).getByText("index.android.bundle")).toBeTruthy();
    expect(within(table).getByText("Hermes bundle")).toBeTruthy();
    expect(within(table).getByText("2.0 MiB")).toBeTruthy();
    expect(within(table).getAllByText("Verified")).toHaveLength(2);
    expect(await screen.findByRole("button", { name: "Request deployment" })).toBeTruthy();
  });

  it("tells how to sign a draft", async () => {
    reply("GetUpdate", ok({ update: { ...update, status: "UPDATE_STATUS_DRAFT" }, files }));
    renderWithClient(<UpdateDetail orgId="o1" appId="a1" updateId={id} />);
    expect(await screen.findByText("Draft")).toBeTruthy();
    expect(screen.getByText(new RegExp(`patchpilot update sign ${id}`))).toBeTruthy();
  });

  it("says not found for another organization's update", async () => {
    reply("GetUpdate", { status: 404, body: { code: "not_found", message: "not found" } });
    renderWithClient(<UpdateDetail orgId="o1" appId="a1" updateId="zz" />);
    expect(await screen.findByRole("heading", { name: "Update not found" })).toBeTruthy();
  });
});

describe("formatBytes", () => {
  it("picks a readable unit", () => {
    expect(formatBytes(512n)).toBe("512 B");
    expect(formatBytes(1536n)).toBe("1.5 KiB");
    expect(formatBytes(3n * 1024n * 1024n)).toBe("3.0 MiB");
  });
});
