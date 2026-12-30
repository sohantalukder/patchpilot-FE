import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Platform, type App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { EditAppDialog } from "./edit-app-dialog";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const app = { id: "a1", name: "Shop", slug: "shop", platforms: [{ platform: Platform.ANDROID, storeId: "com.example.shop" }] } as unknown as App;

describe("EditAppDialog", () => {
  it("saves the name, the changed store ID and an added platform", async () => {
    reply("UpdateApp", ok({ app: {} }));
    renderWithClient(<EditAppDialog orgId="o1" app={app} open onOpenChange={() => undefined} />);
    fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Shop 2" } });
    fireEvent.change(screen.getByLabelText("Android application ID"), { target: { value: "com.example.shop2" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Add iOS" }));
    fireEvent.change(screen.getByLabelText("iOS bundle ID"), { target: { value: "com.example.shop.ios" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await vi.waitFor(() => expect(bodies.UpdateApp?.length).toBe(1));
    expect(bodies.UpdateApp?.[0]).toMatchObject({
      organizationId: "o1",
      appId: "a1",
      name: "Shop 2",
      platforms: [
        { platform: "PLATFORM_ANDROID", storeId: "com.example.shop2" },
        { platform: "PLATFORM_IOS", storeId: "com.example.shop.ios" },
      ],
    });
  });

  it("refuses a store ID that isn't one, without calling the API", async () => {
    renderWithClient(<EditAppDialog orgId="o1" app={app} open onOpenChange={() => undefined} />);
    fireEvent.change(screen.getByLabelText("Android application ID"), { target: { value: "shop" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("The application ID looks like com.example.app.")).toBeTruthy();
    expect(bodies.UpdateApp).toBeUndefined();
  });
});
