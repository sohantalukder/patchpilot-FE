import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { refused, reply, resetApi, testApi, unavailable } from "../../../../../test-utils";
import { MonitoringLoadState } from "./monitoring-load-state";

beforeEach(resetApi);
afterEach(cleanup);

/** The genuine Connect error the client throws for a reply. */
async function errorFor(r: Parameters<typeof reply>[1]) {
  reply("GetIssue", r);
  return testApi.monitoring.getIssue({ organizationId: "o1", appId: "a1", number: 1 }).catch((e: unknown) => e);
}

const show = (error: unknown, onRetry = () => {}) => render(<MonitoringLoadState error={error} what="the issues" missing="Issue not found." onRetry={onRetry} retrying={false} />);

describe("MonitoringLoadState", () => {
  it("explains the billing lockout", async () => {
    show(await errorFor(refused("permission_denied", "your role does not allow this")));
    expect(screen.getByText("Your role can't see monitoring.")).toBeTruthy();
  });

  it("says a missing record is missing", async () => {
    show(await errorFor(refused("not_found", "no such issue")));
    expect(screen.getByText("Issue not found.")).toBeTruthy();
  });

  it("offers a retry otherwise", async () => {
    const retry = vi.fn();
    show(await errorFor(unavailable), retry);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });
});
