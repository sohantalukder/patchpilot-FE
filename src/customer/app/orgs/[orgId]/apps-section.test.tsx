import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { calls, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { AppsSection } from "./apps-section";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const shop = {
  id: "a1", name: "Shop", slug: "shop",
  platforms: [{ platform: "PLATFORM_ANDROID", storeId: "com.example.shop" }, { platform: "PLATFORM_IOS", storeId: "com.example.shop" }],
};

describe("AppsSection", () => {
  it("lists apps with their platforms and links to each", async () => {
    reply("ListApps", ok({ apps: [shop] }));
    renderWithClient(<AppsSection orgId="o1" canRegister={false} />);
    const link = await screen.findByRole("link", { name: "Shop" });
    expect(link.getAttribute("href")).toBe("/orgs/o1/apps/a1");
    const platforms = screen.getByRole("list", { name: "Platforms of Shop" });
    expect(within(platforms).getByText("Android")).toBeTruthy();
    expect(within(platforms).getByText("iOS")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Register app" })).toBeNull();
  });

  it("explains the empty state by role", async () => {
    reply("ListApps", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister={false} />);
    expect(await screen.findByText(/An owner or admin registers apps/)).toBeTruthy();
  });

  it("registers an app, suggesting the slug, then shows the CLI's next steps", async () => {
    reply("ListApps", ok({}), ok({ apps: [shop] }));
    reply("CreateApp", ok({ app: shop }));
    renderWithClient(<AppsSection orgId="o1" canRegister />);
    fireEvent.click(await screen.findByRole("button", { name: "Register app" }));
    fireEvent.change(screen.getByLabelText("App name"), { target: { value: "My Shop" } });
    expect((screen.getByLabelText("Slug") as HTMLInputElement).value).toBe("my-shop");
    fireEvent.change(screen.getByLabelText("Application ID"), { target: { value: "com.example.shop" } });
    fireEvent.change(screen.getByLabelText("Bundle ID"), { target: { value: "com.example.shop" } });
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(await screen.findByText("Registered Shop.")).toBeTruthy();
    expect(screen.getByText(/patchpilot init --app shop/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Shop" }).getAttribute("href")).toBe("/orgs/o1/apps/a1");
  });

  it("validates before calling the API", async () => {
    reply("ListApps", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister />);
    fireEvent.click(await screen.findByRole("button", { name: "Register app" }));
    fireEvent.click(screen.getByLabelText("Android"));
    fireEvent.click(screen.getByLabelText("iOS"));
    fireEvent.click(screen.getAllByRole("button", { name: "Register app" }).at(-1)!);
    expect(screen.getByText("Enter a name for the app.")).toBeTruthy();
    expect(screen.getByText("Choose at least one platform.")).toBeTruthy();
    expect(calls).not.toContain("CreateApp");
  });

  it("explains a taken slug on the field", async () => {
    reply("ListApps", ok({}));
    reply("CreateApp", { status: 409, body: { code: "already_exists", message: "already exists: slug" } });
    renderWithClient(<AppsSection orgId="o1" canRegister />);
    fireEvent.click(await screen.findByRole("button", { name: "Register app" }));
    fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Shop" } });
    fireEvent.click(screen.getByLabelText("iOS"));
    fireEvent.change(screen.getByLabelText("Application ID"), { target: { value: "com.example.shop" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Register app" }).at(-1)!);
    expect(await screen.findByText("Another app in this organization already uses this slug.")).toBeTruthy();
  });
});
