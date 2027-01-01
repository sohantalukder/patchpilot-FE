import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { FeedbackPage } from "./feedback-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("FeedbackPage", () => {
  it("lists open feedback, switches to resolved, and asks for contacts on request", async () => {
    reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: "ROLE_OWNER" }] }));
    reply("ListFeedback", ok({ feedback: [{ id: "f1", message: "Pay did nothing", appVersion: "4.2.0", appBuild: "412", status: "open" }] }), ok({ feedback: [] }), ok({ feedback: [] }));
    renderWithClient(<FeedbackPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Pay did nothing")).toBeTruthy();
    expect(bodies.ListFeedback?.[0]).toEqual({ organizationId: "o1", appId: "a1", status: "open" });
    fireEvent.click(screen.getByRole("button", { name: "Resolved" }));
    expect(await screen.findByText("No resolved feedback.")).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Show names and emails" }));
    await waitFor(() => expect(bodies.ListFeedback?.[2]).toEqual({ organizationId: "o1", appId: "a1", status: "resolved", includeContact: true }));
  });
});
