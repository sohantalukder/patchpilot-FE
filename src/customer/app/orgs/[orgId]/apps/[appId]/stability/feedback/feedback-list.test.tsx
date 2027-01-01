import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { contactLine, FeedbackList } from "./feedback-list";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const feedback = [
  { id: "f1", message: "Pay did nothing", appVersion: "4.2.0", appBuild: "412", name: "Dana", email: "dana@example.com", status: "open", issueNumber: 8, issueType: "CheckoutError" },
  { id: "f2", message: "Slow search", appVersion: "4.2.0", appBuild: "412", name: "", email: "", status: "resolved", issueNumber: 0, issueType: "" },
] as never[];

describe("FeedbackList", () => {
  it("shows contacts only when asked", () => {
    expect(contactLine({ name: "Dana", email: "d@x.example" }, true)).toBe("Dana · d@x.example");
    expect(contactLine({ name: "", email: "" }, true)).toBe("No contact given");
    expect(contactLine({ name: "Dana", email: "" }, false)).toBe("");
  });

  it("links the issue and resolves or reopens for triagers", async () => {
    reply("SetFeedbackStatus", ok({}), ok({}));
    renderWithClient(<FeedbackList orgId="o1" appId="a1" feedback={feedback} contactShown canManage />);
    expect(screen.getByRole("link", { name: "#8 CheckoutError" })).toBeTruthy();
    expect(screen.getByText("Dana · dana@example.com")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    await waitFor(() => expect(bodies.SetFeedbackStatus?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "f1", status: "resolved" }));
    fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
    await waitFor(() => expect(bodies.SetFeedbackStatus?.[1]).toEqual({ organizationId: "o1", appId: "a1", id: "f2", status: "open" }));
  });

  it("is read-only for people who can't triage", () => {
    renderWithClient(<FeedbackList orgId="o1" appId="a1" feedback={feedback} contactShown={false} canManage={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Resolved")).toBeTruthy();
    expect(screen.queryByText(/dana@example.com/)).toBeNull();
  });
});
