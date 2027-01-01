import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { SourceMapList } from "./source-map-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const sha = (c: string) => c.repeat(64);

describe("SourceMapList", () => {
  it("lists each map's bundle, platform, version, status and upload time", async () => {
    reply(
      "ListSymbolFiles",
      ok({
        files: [
          { bundleSha256: sha("a"), platform: "ios", appVersion: "1.4.0", status: "ready", createTime: "2026-12-31T09:00:00Z" },
          { bundleSha256: sha("b"), platform: "android", status: "rejected", rejectReason: "not a version 3 source map", createTime: "2026-12-30T09:00:00Z" },
          { bundleSha256: sha("c"), platform: "android", status: "processing" },
          { kind: "r8_mapping", debugId: "412", platform: "android", status: "ready" },
          { kind: "native_lines", debugId: "b1b1b1b1c0ffee01", platform: "android", status: "ready" },
        ],
      }),
    );
    renderWithClient(<SourceMapList orgId="o1" appId="a1" />);
    expect((await screen.findByText(`${"a".repeat(12)}…`)).getAttribute("title")).toBe(`bundle ${sha("a")}`);
    expect(bodies.ListSymbolFiles?.[0]).toEqual({ organizationId: "o1", appId: "a1" });
    expect(screen.getByText("iOS")).toBeTruthy();
    expect(screen.getByText("1.4.0")).toBeTruthy();
    expect(screen.getAllByText("Ready")).toHaveLength(3);
    expect(screen.getByText("Rejected")).toBeTruthy();
    expect(screen.getByText("not a version 3 source map")).toBeTruthy();
    expect(screen.getByText("Processing")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Copy bundle ID" })).toHaveLength(3);
    expect(screen.getByText("R8 mapping")).toBeTruthy();
    expect(screen.getByText("412").getAttribute("title")).toBe("app build 412");
    expect(screen.getByText("Native lines")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy build ID" })).toBeTruthy();
  });

  it("points to the CLI when nothing was uploaded", async () => {
    reply("ListSymbolFiles", ok({}));
    renderWithClient(<SourceMapList orgId="o1" appId="a1" />);
    expect(await screen.findByText("No source maps yet.")).toBeTruthy();
    expect(screen.getByText(/patchpilot symbols upload --platform <android\|ios>/)).toBeTruthy();
  });

  it("points native apps to R8, native and dSYM uploads", async () => {
    reply("ListSymbolFiles", ok({ files: [] }));
    renderWithClient(<SourceMapList orgId="o1" appId="a1" reactNative={false} />);
    expect(await screen.findByText("No symbol files yet.")).toBeTruthy();
    expect(screen.getByText(/--dsym <App.app.dSYM>/)).toBeTruthy();
  });

  it("explains a billing member's lockout", async () => {
    reply("ListSymbolFiles", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<SourceMapList orgId="o1" appId="a1" />);
    expect(await screen.findByText("Your role can't see monitoring.")).toBeTruthy();
  });
});
