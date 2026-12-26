import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { ReactNativeOnly } from "./react-native-only";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ReactNativeOnly", () => {
  it("shows the page for a React Native app", async () => {
    reply("GetApp", ok({ app: { id: "a1", name: "Shop", framework: "FRAMEWORK_REACT_NATIVE" } }));
    renderWithClient(<ReactNativeOnly orgId="o1" appId="a1" title="Updates"><p>update list</p></ReactNativeOnly>);
    expect(await screen.findByText("update list")).toBeTruthy();
  });

  it("explains and links to Data for other frameworks instead of the page", async () => {
    reply("GetApp", ok({ app: { id: "a1", name: "Shop", framework: "FRAMEWORK_KOTLIN_MULTIPLATFORM" } }));
    renderWithClient(<ReactNativeOnly orgId="o1" appId="a1" title="Releases"><p>release list</p></ReactNativeOnly>);
    expect(await screen.findByText("Code updates are React Native only.")).toBeTruthy();
    expect(screen.getByText(/Shop is a Kotlin Multiplatform app/)).toBeTruthy();
    expect(screen.queryByText("release list")).toBeNull();
    expect(screen.getByRole("link", { name: "Open Data" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/data");
  });
});
