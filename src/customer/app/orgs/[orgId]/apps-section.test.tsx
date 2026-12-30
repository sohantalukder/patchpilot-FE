import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, choose, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { AppsSection } from "./apps-section";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const shop = {
  id: "a1", name: "Shop", slug: "shop",
  platforms: [{ platform: "PLATFORM_ANDROID", storeId: "com.example.shop" }, { platform: "PLATFORM_IOS", storeId: "com.example.shop" }],
};

describe("AppsSection", () => {
  it("lists apps with their platforms, activations and what each channel serves", async () => {
    reply("ListApps", ok({ apps: [shop] }));
    reply("ListDeployments", ok({ deployments: [{ id: "d1", channel: "production", platform: "PLATFORM_ANDROID", updateId: "u1234567890abcdef", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 2500 }] }));
    renderWithClient(<AppsSection orgId="o1" canRegister={false} activations={new Map([["a1", 1200n]])} registering={false} onRegistering={() => {}} />);
    const link = await screen.findByRole("link", { name: "Shop" });
    expect(link.getAttribute("href")).toBe("/orgs/o1/apps/a1");
    const row = screen.getByRole("row", { name: /Shop/ });
    expect(within(row).getByText("Android, iOS")).toBeTruthy();
    expect(within(row).getByText("1.2K")).toBeTruthy();
    expect(await within(row).findByText("25%")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Production" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Register app" })).toBeNull();
  });

  it("shows an app waiting to be deleted with its date and Restore, and restores it", async () => {
    reply("ListApps", ok({ apps: [{ ...shop, deleteTime: "2027-01-29T00:00:00Z" }] }), ok({ apps: [shop] }));
    reply("RestoreApp", ok({ app: shop }));
    reply("ListDeployments", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister isOwner activations={new Map()} registering={false} onRegistering={() => {}} />);
    const restore = await screen.findByRole("button", { name: "Restore Shop" });
    expect(screen.queryByRole("link", { name: "Shop" })).toBeNull();
    expect(screen.getByText(/Deletes/)).toBeTruthy();
    fireEvent.click(restore);
    await waitFor(() => expect(bodies.RestoreApp?.[0]).toEqual({ organizationId: "o1", appId: "a1" }));
    expect(await screen.findByRole("link", { name: "Shop" })).toBeTruthy();
  });

  it("pages with the API's token, and sends only the settled search and the platform", async () => {
    reply("ListApps", ok({ apps: [shop], nextPageToken: "t2" }), ok({ apps: [{ ...shop, id: "a2", name: "Notes", slug: "notes" }] }), ok({}));
    reply("ListDeployments", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister={false} activations={new Map()} registering={false} onRegistering={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByRole("link", { name: "Notes" })).toBeTruthy();
    expect(screen.getByText("Page 2")).toBeTruthy();
    expect(bodies.ListApps?.[1]).toMatchObject({ pageToken: "t2", pageSize: 50 });

    const box = screen.getByLabelText("Search apps");
    fireEvent.change(box, { target: { value: "z" } });
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(await screen.findByText("Nothing matches.")).toBeTruthy();
    await waitFor(() => expect(bodies.ListApps?.at(-1)).toMatchObject({ search: "zzz" }));
    expect(bodies.ListApps?.some((b) => (b as { search?: string }).search === "z")).toBe(false);
    expect(bodies.ListApps?.at(-1)).not.toHaveProperty("pageToken", "t2");

    await choose(screen.getByRole("combobox", { name: "Platform" }), "iOS");
    await waitFor(() => expect(bodies.ListApps?.at(-1)).toMatchObject({ search: "zzz", platform: "PLATFORM_IOS" }));
  });

  it("explains the empty state by role", async () => {
    reply("ListApps", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister={false} activations={new Map()} registering={false} onRegistering={() => {}} />);
    expect(await screen.findByText(/An owner or admin registers apps/)).toBeTruthy();
  });

  it("registers an app, suggesting the slug, then shows the CLI's next steps", async () => {
    reply("ListApps", ok({}), ok({ apps: [shop] }));
    reply("CreateApp", ok({ app: shop }));
    renderWithClient(<AppsSection orgId="o1" canRegister activations={new Map()} registering onRegistering={() => {}} />);
    await screen.findByLabelText("App name");
    fireEvent.change(screen.getByLabelText("App name"), { target: { value: "My Shop" } });
    expect((screen.getByLabelText("Slug") as HTMLInputElement).value).toBe("my-shop");
    fireEvent.change(screen.getByLabelText("Application ID"), { target: { value: "com.example.shop" } });
    fireEvent.change(screen.getByLabelText("Bundle ID"), { target: { value: "com.example.shop" } });
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(await screen.findByText("Registered Shop.")).toBeTruthy();
    expect(screen.getByText(/patchpilot init --app shop/)).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /Open Shop|Shop/ })[0]!.getAttribute("href")).toBe("/orgs/o1/apps/a1");
  });

  it("validates before calling the API", async () => {
    reply("ListApps", ok({}));
    renderWithClient(<AppsSection orgId="o1" canRegister activations={new Map()} registering onRegistering={() => {}} />);
    await screen.findByLabelText("App name");
    fireEvent.click(screen.getByLabelText("Android"));
    fireEvent.click(screen.getByLabelText("iOS"));
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(screen.getByText("Enter a name for the app.")).toBeTruthy();
    expect(screen.getByText("Choose at least one platform.")).toBeTruthy();
    expect(calls).not.toContain("CreateApp");
  });

  it("explains a taken slug on the field", async () => {
    reply("ListApps", ok({}));
    reply("CreateApp", { status: 409, body: { code: "already_exists", message: "already exists: slug" } });
    renderWithClient(<AppsSection orgId="o1" canRegister activations={new Map()} registering onRegistering={() => {}} />);
    await screen.findByLabelText("App name");
    fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Shop" } });
    fireEvent.click(screen.getByLabelText("iOS"));
    fireEvent.change(screen.getByLabelText("Application ID"), { target: { value: "com.example.shop" } });
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(await screen.findByText("Another app in this organization already uses this slug.")).toBeTruthy();
  });
});
