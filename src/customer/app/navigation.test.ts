import { Framework, Role, type App, type Organization } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { canApprove, contextTabs, destinations, matching, settingsPages } from "./navigation";

const org = { id: "o1", name: "Acme", myRole: Role.OWNER } as Organization;
const app = { id: "a1", name: "Field Notes" } as App;

describe("navigation", () => {
  it("gives an organization's pages to roles that can use them", () => {
    expect(contextTabs("o1", undefined, "/orgs/o1/settings/billing", Role.OWNER).map((t) => `${t.label}${t.active ? "*" : ""}`)).toEqual([
      "Overview", "API tokens", "Activity", "Settings*", "Support",
    ]);
    expect(contextTabs("o1", undefined, "/orgs/o1", Role.DEVELOPER).map((t) => t.label)).toEqual(["Overview", "Settings", "Support"]);
    expect(contextTabs("o1", undefined, "/orgs/o1/support/12", Role.DEVELOPER).find((t) => t.active)?.label).toBe("Support");
    expect(contextTabs(undefined, undefined, "/", Role.OWNER)).toEqual([]);
    expect(contextTabs("o1", undefined, "/orgs/o1/settings/webhooks", Role.OWNER).find((t) => t.label === "Settings")).toMatchObject({ href: "/orgs/o1/settings", active: true });
    expect(contextTabs("o1", undefined, "/orgs/o1", Role.DEVELOPER).find((t) => t.label === "Settings")?.href).toBe("/orgs/o1/settings");
  });

  it("nests the Settings screens: the organization's first, Billing for billing readers, your own last", () => {
    expect(settingsPages("o1", "/orgs/o1/settings/webhooks", Role.ADMIN).map((t) => `${t.label}${t.active ? "*" : ""}`)).toEqual([
      "General", "Members", "Billing", "Webhooks*", "Support access", "Data export", "Notifications", "Account", "Security",
    ]);
    expect(settingsPages("o1", "/orgs/o1", Role.DEVELOPER).map((t) => t.label)).toEqual(["General", "Members", "Notifications", "Account", "Security"]);
    expect(settingsPages("o1", "/orgs/o1", Role.BILLING).map((t) => t.label)).toEqual(["General", "Members", "Billing", "Notifications", "Account", "Security"]);
  });

  it("keeps an app section active on its detail pages", () => {
    const tabs = contextTabs("o1", "a1", "/orgs/o1/apps/a1/deployments/d1", Role.OWNER);
    expect(tabs.find((t) => t.active)?.label).toBe("Deployments");
    expect(tabs.find((t) => t.label === "Overview")?.active).toBe(false);
    expect(tabs.map((t) => t.label)).toEqual(["Overview", "Insights", "Stability", "Deployments", "Updates", "Data", "Store", "Releases", "Runtimes", "Signing keys"]);
    expect(contextTabs("o1", "a1", "/orgs/o1/apps/a1/data", Role.VIEWER).find((t) => t.active)?.href).toBe("/orgs/o1/apps/a1/data");
  });

  it("leaves code pages out for apps that aren't React Native", () => {
    expect(contextTabs("o1", "a1", "/orgs/o1/apps/a1", Role.OWNER, false).map((t) => t.label)).toEqual(["Overview", "Insights", "Stability", "Deployments", "Data", "Store", "Signing keys"]);
    const flutter = { id: "a2", name: "Shop", framework: Framework.FLUTTER } as App;
    const labels = destinations([org], org, [flutter]).filter((d) => d.group === "Apps").map((d) => d.label);
    expect(labels).toEqual(["Shop", "Shop · Deployments", "Shop · Data", "Shop · Store", "Shop · Stability", "Shop · Sessions and devices"]);
  });

  it("hides Stability from billing members", () => {
    expect(contextTabs("o1", "a1", "/orgs/o1/apps/a1", Role.BILLING).map((t) => t.label)).not.toContain("Stability");
    expect(contextTabs("o1", "a1", "/orgs/o1/apps/a1", Role.VIEWER).map((t) => t.label)).toContain("Stability");
    expect(contextTabs("o1", "a1", "/orgs/o1/apps/a1/stability/issues/12", Role.VIEWER).find((t) => t.active)?.label).toBe("Stability");
    expect(destinations([org], { ...org, myRole: Role.BILLING }, [app]).map((d) => d.label)).not.toContain("Field Notes · Sessions and devices");
  });

  it("knows who approves", () => {
    expect([Role.OWNER, Role.ADMIN, Role.APPROVER].every(canApprove)).toBe(true);
    expect(canApprove(Role.DEVELOPER) || canApprove(undefined)).toBe(false);
  });

  it("lists and filters palette destinations", () => {
    const all = destinations([org, { id: "o2", name: "Globex" } as Organization], org, [app]);
    expect(all.filter((d) => d.group === "Organizations").map((d) => d.label)).toEqual(["Acme", "Globex"]);
    expect(matching(all, "field dep").map((d) => d.href)).toEqual(["/orgs/o1/apps/a1/deployments"]);
    expect(matching(all, "acme billing")[0]?.href).toBe("/orgs/o1/settings/billing");
  });
});
