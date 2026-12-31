import type { IssueEvent } from "@patchpilot/api/customer";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { beforeError, Breadcrumbs, Contexts, EventTags, GroupingSection, Highlights, SdkSection } from "./event-sections";

afterEach(cleanup);

const at = (ms: number) => ({ seconds: BigInt(Math.floor(ms / 1000)), nanos: (ms % 1000) * 1e6 });
const base = Date.UTC(2027, 0, 1, 1, 8, 56);
const event = {
  id: "e1",
  time: at(base),
  platform: "ios",
  installation: "0123456789abcdef",
  verified: true,
  handled: false,
  mechanism: "jsGlobal",
  appVersion: "2.4.1",
  appBuild: "118",
  updateId: "",
  channel: "production",
  sdk: "patchpilot-monitor 0.3.0",
  exceptions: [{ type: "TypeError", message: "x is undefined", frames: [] }],
  rawTrace: "",
  steps: [
    { type: "screen", text: "Opened <Cart>", time: at(base - 12_400) },
    { type: "http", text: "GET /cart 200", time: at(base - 2_000) },
  ],
  device: { model: "iPhone15,2", osVersion: "18.1" },
  state: {},
  tags: { plan: "javascript:alert(1)" },
  flags: { newCheckout: "true" },
  dataRevision: "r12",
  launchCrash: true,
  userIdHash: "",
  threads: [],
} as unknown as IssueEvent;

describe("event sections", () => {
  it("shows the highlights, the device and the app's tags and flags as text, linking the installation", () => {
    render(
      <>
        <Highlights event={event} />
        <EventTags event={event} />
        <Contexts orgId="o1" appId="a1" event={event} />
        <SdkSection event={event} />
      </>,
    );
    expect(within(screen.getByRole("region", { name: "Highlights" })).getByText("Launch crash").nextSibling?.textContent).toBe("yes");
    expect(screen.getByText("2.4.1 (118)")).toBeTruthy();
    expect(screen.getByText("r12")).toBeTruthy();
    expect(screen.getAllByText("iPhone15,2").length).toBeGreaterThan(0);
    expect(screen.getByText("newCheckout").nextSibling?.textContent).toBe("true");
    expect(screen.getByText("javascript:alert(1)").closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: "0123456789abcdef" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations/0123456789abcdef");
    expect(screen.getByText("patchpilot-monitor")).toBeTruthy();
    expect(screen.queryByText("User ID hash")).toBeNull();
  });

  it("never links an installation that isn't a short ID", () => {
    render(<Contexts orgId="o1" appId="a1" event={{ ...event, installation: "javascript:alert(1)", userIdHash: "ab".repeat(16) }} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("ab".repeat(16))).toBeTruthy();
  });

  it("lists breadcrumbs oldest first with their time before the error, ending at the error", () => {
    render(<Breadcrumbs event={event} />);
    const rows = within(screen.getByRole("list", { name: "Breadcrumbs, oldest first" })).getAllByRole("listitem");
    expect(rows.map((r) => r.textContent)).toEqual(["screenOpened <Cart>−12.4s", "httpGET /cart 200−2.0s", "errorTypeError: x is undefined0.0s"]);
  });

  it("writes longer gaps before the error in minutes and hours", () => {
    const step = (ms: number) => ({ type: "log", text: "", time: at(base - ms) }) as unknown as IssueEvent["steps"][number];
    expect([beforeError(step(3_522_200), event), beforeError(step(11_100_000), event)]).toEqual(["−58m 42s", "−3h 5m"]);
  });

  it("filters breadcrumbs by text once there are more than a few, and folds all but the last ten", () => {
    const steps = Array.from({ length: 14 }, (_, i) => ({ type: i % 2 ? "log" : "tap", text: `step ${i}`, time: at(base - (14 - i) * 1000) }));
    render(<Breadcrumbs event={{ ...event, steps } as unknown as IssueEvent} />);
    expect(screen.queryByText("step 0")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show 4 earlier" }));
    expect(screen.getByText("step 0")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Search breadcrumbs" }), { target: { value: "step 13" } });
    expect(screen.getByText("step 13")).toBeTruthy();
    expect(screen.queryByText("step 12")).toBeNull();
  });

  it("shows which grouping hash was used and the lines it came from", () => {
    const grouping = {
      used: "app",
      hashes: [
        { kind: "app", hash: "3c9e41d0aa11bb22", lines: ["stack", "TypeError", "shop\tCart.pay"] },
        { kind: "value", hash: "e41a0c66cc33dd44", lines: ["value", "TypeError", "x is undefined"] },
      ],
    };
    render(<GroupingSection event={{ ...event, grouping } as unknown as IssueEvent} />);
    expect(screen.getByText("Used").parentElement?.textContent).toContain("App stack");
    expect(screen.getByText("Not used").parentElement?.textContent).toContain("Message");
    expect(screen.getByText(/shop\s+Cart\.pay/)).toBeTruthy();
  });

  it("leaves event grouping out for events kept before it was recorded", () => {
    const { container } = render(<GroupingSection event={event} />);
    expect(container.textContent).toBe("");
  });
});
