import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StabilityNav } from "./stability-nav";

afterEach(cleanup);

describe("StabilityNav", () => {
  it("links the Stability screens and marks the current one", () => {
    render(<StabilityNav orgId="o1" appId="a1" current="installations" />);
    expect(screen.getByRole("link", { name: "Issues" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability");
    expect(screen.getByRole("link", { name: "Releases" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/releases");
    expect(screen.getByRole("link", { name: "Performance" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/performance");
    expect(screen.getByRole("link", { name: "Logs" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/logs");
    expect(screen.getByRole("link", { name: "Explore" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/explore");
    expect(screen.getByRole("link", { name: "Dashboards" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/dashboards");
    expect(screen.getByRole("link", { name: "Monitors" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/monitors");
    const here = screen.getByRole("link", { name: "Sessions and devices" });
    expect(here.getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations");
    expect(here.getAttribute("aria-current")).toBe("page");
  });
});
