import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "./test-utils";

const nav = vi.hoisted(() => ({ params: {} as Record<string, string>, pathname: "/" }));
vi.mock("next/navigation", () => ({ useParams: () => nav.params, usePathname: () => nav.pathname }));
vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

const { CustomerSidebar, CustomerSidebarHeader, useCustomerTabs } = await import("./customer-nav");
const { SidebarProvider } = await import("@patchpilot/ui/components/sidebar");

function Tabs() {
  const tabs = useCustomerTabs();
  return (
    <nav>
      {tabs?.map((t) => (
        <a key={t.href} href={t.href} aria-current={t.active ? "page" : undefined}>
          {t.label}
        </a>
      ))}
    </nav>
  );
}

function show(params: Record<string, string>, pathname: string) {
  nav.params = params;
  nav.pathname = pathname;
  renderWithClient(
    <SidebarProvider>
      <CustomerSidebarHeader />
      <CustomerSidebar />
      <Tabs />
    </SidebarProvider>,
  );
}

describe("customer header navigation", () => {
  beforeEach(() => {
    resetApi();
    reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: "ROLE_OWNER" }, { id: "o2", name: "Globex", myRole: "ROLE_DEVELOPER" }] }));
    reply("ListApps", ok({ apps: [{ id: "a1", name: "Field Notes", slug: "field-notes" }] }));
    reply("GetApp", ok({ app: { id: "a1", name: "Field Notes", slug: "field-notes" } }));
  });
  afterEach(cleanup);

  it("gives owners tokens and settings and marks the current page", async () => {
    show({ orgId: "o1" }, "/orgs/o1/members");
    expect(await screen.findByRole("link", { name: "API tokens" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Settings" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Members" }).getAttribute("aria-current")).toBe("page");
    expect(await screen.findByText("Acme")).toBeTruthy();
  });

  it("hides tokens and settings from developers", async () => {
    show({ orgId: "o2" }, "/orgs/o2");
    expect(await screen.findByText("Globex")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "API tokens" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Settings" })).toBeNull();
  });

  it("shows the open app's views and keeps Deployments active on a deployment page", async () => {
    show({ orgId: "o1", appId: "a1" }, "/orgs/o1/apps/a1/deployments/d1");
    expect(await screen.findByText("Field Notes")).toBeTruthy();
    const deployments = screen.getByRole("link", { name: "Deployments" });
    expect(deployments.getAttribute("href")).toBe("/orgs/o1/apps/a1/deployments");
    expect(deployments.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
  });

  it("shows only the home link and brand on the organizations home", () => {
    show({}, "/");
    expect(screen.queryByRole("link", { name: "Apps" })).toBeNull();
    expect(screen.getByRole("link", { name: "PatchPilot" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Organizations" }).getAttribute("aria-current")).toBe("page");
  });

  it("lists the organization's apps in the sidebar", async () => {
    show({ orgId: "o1" }, "/orgs/o1");
    expect((await screen.findByRole("link", { name: /Field Notes/ })).getAttribute("href")).toBe("/orgs/o1/apps/a1");
    expect(screen.queryByRole("navigation")?.textContent ?? "").not.toContain("Overview");
  });
});
