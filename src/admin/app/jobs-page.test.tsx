import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { JobsPage } from "./jobs-page";
import { SessionGate } from "./session-gate";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function render(roles: string[]) {
  reply("GetMe", ok({ identityId: "s1", email: "o@patchpilot.test", displayName: "Olu", roles }));
  reply("ListFailedJobs", ok({ jobs: [
    { id: "42", kind: "telemetry_rollup", state: "discarded", attempt: 1, maxAttempts: 1, lastError: "rollup timed out", createTime: "2026-12-25T10:00:00Z" },
    { id: "43", kind: "billing_event", state: "retryable", attempt: 2, maxAttempts: 25, lastError: "deadlock", createTime: "2026-12-25T09:00:00Z" },
  ] }));
  renderWithClient(
    <SessionGate returnTo="/jobs">
      <JobsPage />
    </SessionGate>,
  );
}

describe("JobsPage", () => {
  it("lets operations retry a failed job, not one already retrying", async () => {
    reply("RetryJob", ok({}));
    render(["STAFF_ROLE_OPERATIONS"]);
    expect(await screen.findByText("rollup timed out")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => expect(bodies.RetryJob?.[0]).toEqual({ id: "42" }));
  });

  it("shows security the jobs without a retry button", async () => {
    render(["STAFF_ROLE_SECURITY"]);
    expect(await screen.findByText("telemetry_rollup")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("keeps billing staff out without calling the API", async () => {
    render(["STAFF_ROLE_BILLING"]);
    expect(await screen.findByText("Operations, security and staff admins only.")).toBeTruthy();
    expect(calls).not.toContain("ListFailedJobs");
  });
});
