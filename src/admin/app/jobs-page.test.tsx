import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { JobsPage } from "./jobs-page";
import { SessionGate } from "./session-gate";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function render(roles: string[], ...pages: ReturnType<typeof ok>[]) {
  reply("GetMe", ok({ identityId: "s1", email: "o@patchpilot.test", displayName: "Olu", roles }));
  if (pages.length) reply("ListFailedJobs", ...pages);
  else reply("ListFailedJobs", ok({ jobs: [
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

  it("pages with the API's token and searches once typing stops", async () => {
    const job = (id: string) => ({ id, kind: "telemetry_rollup", state: "discarded", attempt: 1, maxAttempts: 1, lastError: `error ${id}`, createTime: "2026-12-25T10:00:00Z" });
    render(["STAFF_ROLE_SECURITY"], ok({ jobs: [job("1")], nextPageToken: "t2" }), ok({ jobs: [job("2")] }), ok({ jobs: [] }));
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2")).toBeTruthy();
    expect(bodies.ListFailedJobs?.at(-1)).toMatchObject({ pageToken: "t2", pageSize: 50 });
    expect((screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement).disabled).toBe(true);

    const box = screen.getByLabelText("Search by kind or error");
    fireEvent.change(box, { target: { value: "d" } });
    fireEvent.change(box, { target: { value: "deadlock" } });
    expect(await screen.findByText("Nothing matches.")).toBeTruthy();
    await waitFor(() => expect(bodies.ListFailedJobs?.at(-1)).toMatchObject({ search: "deadlock" }));
    expect(bodies.ListFailedJobs?.some((b) => (b as { search?: string }).search === "d")).toBe(false);
    expect(bodies.ListFailedJobs?.some((b) => (b as { search?: string; pageToken?: string }).search === "deadlock" && (b as { pageToken?: string }).pageToken === "t2")).toBe(false);
  });

  it("keeps billing staff out without calling the API", async () => {
    render(["STAFF_ROLE_BILLING"]);
    expect(await screen.findByText("Operations, security and staff admins only.")).toBeTruthy();
    expect(calls).not.toContain("ListFailedJobs");
  });
});
