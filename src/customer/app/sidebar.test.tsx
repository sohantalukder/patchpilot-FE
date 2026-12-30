import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "./test-utils";

const nav = vi.hoisted(() => ({ params: {} as Record<string, string>, pathname: "/", pushed: [] as string[] }));
vi.mock("next/navigation", () => ({
  useParams: () => nav.params,
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: (href: string) => nav.pushed.push(href) }),
}));
vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

const { SidebarNav, SidebarTop } = await import("./sidebar-nav");
const { HelpMenu } = await import("./help-menu");
const { OrgAccountMenu } = await import("./org-account-menu");
const { SidebarProvider } = await import("@patchpilot/ui/components/sidebar");

function show(params: Record<string, string>, pathname: string, ui: React.ReactNode) {
  nav.params = params;
  nav.pathname = pathname;
  renderWithClient(<SidebarProvider>{ui}</SidebarProvider>);
}

beforeEach(() => {
  resetApi();
  nav.pushed.length = 0;
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: "ROLE_OWNER" }, { id: "o2", name: "Globex", myRole: "ROLE_DEVELOPER" }] }));
  reply("ListApps", ok({ apps: [{ id: "a1", name: "Field Notes", slug: "field-notes" }, { id: "a2", name: "Shop", slug: "shop" }] }));
  reply("ListDeployments", ok({ deployments: [{ id: "d1", channel: "staging", platform: "PLATFORM_ANDROID", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 10000 }] }));
  reply("GetStatus", ok({ ready: true }));
});
afterEach(cleanup);

describe("customer sidebar", () => {
  it("nests the open app's pages under it in the apps tree, and keeps other apps folded", async () => {
    show({ orgId: "o1", appId: "a1" }, "/orgs/o1/apps/a1/deployments/d1", <SidebarNav />);
    const field = await screen.findByRole("button", { name: /Field Notes/ });
    expect(field.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Deployments" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: /Shop/ }).getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /Shop/ }));
    expect(screen.getAllByRole("link", { name: "Releases" })).toHaveLength(2);
    expect((await screen.findAllByLabelText("Live update")).length).toBeGreaterThan(0);
    fireEvent.click(field);
    expect(field.getAttribute("aria-expanded")).toBe("false"); // the open app folds too
  });

  it("opens the sidebar on an app clicked in the collapsed icon rail", async () => {
    nav.params = { orgId: "o1" };
    nav.pathname = "/orgs/o1";
    const changes: boolean[] = [];
    renderWithClient(
      <SidebarProvider open={false} onOpenChange={(o) => changes.push(o)}>
        <SidebarNav />
      </SidebarProvider>,
    );
    const shop = await screen.findByRole("button", { name: /Shop/ });
    expect(shop.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(shop);
    expect(changes).toEqual([true]);
  });

  it("leaves Updates, Releases and Runtimes out of an app that isn't React Native", async () => {
    reply("ListApps", ok({ apps: [{ id: "a2", name: "Shop", slug: "shop", framework: "FRAMEWORK_FLUTTER" }] }));
    show({ orgId: "o1", appId: "a2" }, "/orgs/o1/apps/a2", <SidebarNav />);
    expect((await screen.findByRole("button", { name: /Shop/ })).getAttribute("aria-expanded")).toBe("true");
    for (const name of ["Overview", "Deployments", "Data", "Store", "Signing keys"]) expect(screen.getByRole("link", { name })).toBeTruthy();
    for (const name of ["Updates", "Releases", "Runtimes"]) expect(screen.queryByRole("link", { name })).toBeNull();
  });

  it("lights the live dot for code updates only, not for a live data deployment", async () => {
    const live = (id: string, track: string) => ({ id, channel: "production", platform: "PLATFORM_ANDROID", state: "DEPLOYMENT_STATE_ACTIVE", track, currentBasisPoints: 10000 });
    reply(
      "ListDeployments",
      ok({ deployments: [live("d1", "DEPLOYMENT_TRACK_DATA")] }),
      ok({ deployments: [live("d2", "DEPLOYMENT_TRACK_CODE"), live("d3", "DEPLOYMENT_TRACK_DATA")] }),
    );
    show({ orgId: "o1" }, "/orgs/o1", <SidebarNav />);
    const dots = await screen.findAllByLabelText("Live update");
    expect(dots).toHaveLength(1);
    expect(within(screen.getByRole("button", { name: /Shop/ })).getByLabelText("Live update")).toBe(dots[0]);
  });

  it("gives workspace pages by role", async () => {
    show({ orgId: "o2" }, "/orgs/o2", <SidebarNav />);
    expect(await screen.findByRole("button", { name: "Settings" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "API tokens" })).toBeNull();
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
  });

  it("offers Register an app only to owners and admins", async () => {
    show({ orgId: "o1" }, "/orgs/o1", <SidebarNav />);
    expect(await screen.findByRole("link", { name: "Register an app" })).toBeTruthy();
    cleanup();
    show({ orgId: "o2" }, "/orgs/o2", <SidebarNav />);
    await screen.findByRole("link", { name: "Home" });
    await screen.findByText("Field Notes");
    expect(screen.queryByRole("link", { name: "Register an app" })).toBeNull();
  });

  it("puts search on top inside an organization", async () => {
    show({ orgId: "o1" }, "/orgs/o1", <SidebarTop />);
    expect(screen.getByRole("button", { name: /Search/ })).toBeTruthy();
  });

  it("lists Docs and Discord under Help in a new tab, and support tickets inside an organization", async () => {
    show({ orgId: "o1" }, "/orgs/o1", <HelpMenu />);
    fireEvent.click(screen.getByRole("button", { name: /Help/ }));
    const list = await screen.findByRole("list", { name: "Help" });
    for (const name of [/Docs/, /Discord/]) expect(within(list).getByRole("link", { name }).getAttribute("target")).toBe("_blank");
    expect(within(list).getByRole("link", { name: "Support tickets" }).getAttribute("href")).toBe("/orgs/o1/support");
    expect(within(list).queryByRole("link", { name: /GitHub issues/ })).toBeNull();
  });

  it("shows Support to every member with the count of unread staff replies", async () => {
    reply("ListTickets", ok({ tickets: [{ number: 1, unread: 2 }, { number: 2, unread: 1 }] }));
    show({ orgId: "o2" }, "/orgs/o2", <SidebarNav />);
    expect((await screen.findByRole("link", { name: "Support" })).getAttribute("href")).toBe("/orgs/o2/support");
    expect(await screen.findByText("unread replies", { exact: false })).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("shows the organization and the person at the foot, with switching and sign-out in one menu", async () => {
    show({ orgId: "o1" }, "/orgs/o1", <OrgAccountMenu me={{ identityId: "i1", displayName: "Dev", email: "dev@example.test" } as never} />);
    const trigger = screen.getByRole("button", { name: "Organization and account" });
    expect(await within(trigger).findByText("Acme")).toBeTruthy();
    expect(within(trigger).getByText("Owner · Dev")).toBeTruthy();
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(await screen.findByRole("menuitem", { name: /Globex/ })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: /Sign out/ })).toBeTruthy();
  });
});
