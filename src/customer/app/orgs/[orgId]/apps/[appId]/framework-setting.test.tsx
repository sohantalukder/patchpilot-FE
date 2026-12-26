import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Framework, type App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { FrameworkSetting } from "./framework-setting";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const app = { id: "a1", name: "Shop", framework: Framework.REACT_NATIVE } as App;

describe("FrameworkSetting", () => {
  it("shows the framework as text to roles that can't change it", () => {
    renderWithClient(<FrameworkSetting orgId="o1" app={app} canEdit={false} />);
    expect(screen.getByText("React Native")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("saves a new framework and shows the API's reason when the app already has code", async () => {
    reply("SetAppFramework", {
      status: 400,
      body: { code: "failed_precondition", message: "failed precondition" },
    });
    renderWithClient(<FrameworkSetting orgId="o1" app={app} canEdit />);
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    await choose(screen.getByRole("combobox", { name: "Framework" }), "Flutter");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("This app already has runtimes or updates, so it stays React Native.")).toBeTruthy();
    expect(bodies.SetAppFramework?.[0]).toEqual({ organizationId: "o1", appId: "a1", framework: "FRAMEWORK_FLUTTER" });
  });
});
