import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { BuildPackages } from "./build-packages";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const event = { platform: "android", appVersion: "4.2.0", appBuild: "412" };

describe("BuildPackages", () => {
  it("lists the build's packages as text and searches them", async () => {
    const packages = Array.from({ length: 12 }, (_, i) => ({ name: i === 0 ? "<b>dio</b>" : `pkg${i}`, version: `1.${i}.0` }));
    reply("GetBuildPackages", ok({ packages }));
    renderWithClient(<BuildPackages orgId="o1" appId="a1" event={event} />);
    expect(await screen.findByText("<b>dio</b>")).toBeTruthy();
    expect(bodies.GetBuildPackages?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", platform: "android", appVersion: "4.2.0", appBuild: "412" });
    fireEvent.change(screen.getByRole("textbox", { name: "Search packages" }), { target: { value: "pkg11" } });
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["pkg111.11.0"]);
  });

  it("says how to upload packages when the build has none", async () => {
    reply("GetBuildPackages", refused("not_found", "no packages were uploaded for this build"));
    renderWithClient(<BuildPackages orgId="o1" appId="a1" event={event} />);
    expect(await screen.findByText(/No packages were uploaded for 4\.2\.0 \(412\)/)).toBeTruthy();
    expect(screen.getByText(/patchpilot monitor packages --platform android --app-version 4\.2\.0 --app-build/)).toBeTruthy();
  });
});
