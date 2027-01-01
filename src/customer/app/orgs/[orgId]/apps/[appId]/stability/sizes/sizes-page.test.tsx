import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { SizesPage } from "./sizes-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const builds = [
  {
    platform: "android", appVersion: "4.2.0", appBuild: "412", format: "aab", download: "41500000", install: "83000000",
    categories: [{ name: "Native libraries", download: "18400000", install: "40000000" }, { name: "Code", download: "5600000", install: "9000000" }],
    files: [{ name: "lib/arm64-v8a/libapp.so", download: "6100000", install: "12800000" }],
    prevVersion: "4.1.0", prevBuild: "411", prevDownload: "40000000", prevInstall: "80000000",
  },
  {
    platform: "android", appVersion: "4.1.0", appBuild: "411", format: "aab", download: "40000000", install: "80000000",
    categories: [{ name: "Native libraries", download: "17200000", install: "38000000" }], files: [],
    prevVersion: "", prevBuild: "", prevDownload: "-1", prevInstall: "-1",
  },
];

describe("SizesPage", () => {
  it("lists builds with their change and shows the picked build's categories against the previous one", async () => {
    reply("ListBuildSizes", ok({ builds }));
    renderWithClient(<SizesPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("+1.5 MB")).toBeTruthy();
    expect(screen.getByText(/vs 4\.1\.0 \(411\)/)).toBeTruthy();
    expect(screen.getByText("+1.2 MB")).toBeTruthy();
    expect(screen.getByText("lib/arm64-v8a/libapp.so")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "4.1.0 (411)" }));
    expect(screen.getByRole("button", { name: "4.1.0 (411)" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText(/vs 4\.1\.0/)).toBeNull();
  });

  it("says how to analyse a build when none was uploaded", async () => {
    reply("ListBuildSizes", ok({ builds: [] }));
    renderWithClient(<SizesPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No build sizes yet.")).toBeTruthy();
    expect(screen.getByText(/patchpilot monitor size/)).toBeTruthy();
  });
});
