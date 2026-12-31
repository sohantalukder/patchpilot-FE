import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { Webhooks } from "./webhooks";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const types = ["deployment.approved", "deployment.published", "deployment.paused", "deployment.resumed", "deployment.withdrawn", "deployment.held", "deployment.released", "guardrail.paused", "issue.created", "quota.threshold"];
const hook = { id: "w-0001", url: "https://hooks.example.com/patchpilot", eventTypes: ["deployment.paused", "quota.threshold"], secretHint: "ppwh_abcdef", createTime: "2026-12-25T10:00:00Z" };
const delivered = { id: "d-0001", eventType: "deployment.paused", state: "succeeded", attempts: 1, statusCode: 200, durationMs: 42, createTime: "2026-12-25T10:01:00Z", lastAttemptTime: "2026-12-25T10:01:00Z" };
const failed = { id: "d-0002", eventType: "webhook.test", state: "failed", attempts: 8, statusCode: 500, durationMs: 12, error: "the endpoint answered 500 Internal Server Error", createTime: "2026-12-25T09:00:00Z" };

describe("Webhooks", () => {
  it("adds an endpoint and shows its secret once", async () => {
    reply("ListWebhooks", ok({ webhooks: [], eventTypes: types, enabled: true }));
    reply("CreateWebhook", ok({ webhook: hook, secret: "ppwh_secret-shown-once" }));
    renderWithClient(<Webhooks orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Endpoint URL"), { target: { value: " https://hooks.example.com/patchpilot " } });
    fireEvent.click(screen.getByRole("button", { name: "Add endpoint" }));
    expect(await screen.findByDisplayValue("ppwh_secret-shown-once")).toBeTruthy();
    expect(bodies.CreateWebhook?.[0]).toEqual({
      organizationId: "o1",
      url: "https://hooks.example.com/patchpilot",
      eventTypes: ["deployment.paused", "guardrail.paused", "deployment.held", "quota.threshold"],
    });
  });

  it("chooses or clears a whole group of events", async () => {
    reply("ListWebhooks", ok({ webhooks: [], eventTypes: types, enabled: true }));
    reply("CreateWebhook", ok({ webhook: hook, secret: "ppwh_secret-shown-once" }));
    renderWithClient(<Webhooks orgId="o1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Choose all deployments events" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose all rollout safety events" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear rollout safety events" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose all stability events" }));
    fireEvent.change(screen.getByLabelText("Endpoint URL"), { target: { value: "https://hooks.example.com/patchpilot" } });
    fireEvent.click(screen.getByRole("button", { name: "Add endpoint" }));
    await screen.findByDisplayValue("ppwh_secret-shown-once");
    expect(new Set((bodies.CreateWebhook?.[0] as { eventTypes: string[] }).eventTypes)).toEqual(
      new Set(["deployment.approved", "deployment.published", "deployment.paused", "deployment.resumed", "deployment.withdrawn", "issue.created", "quota.threshold"]),
    );
  });

  it("checks the URL before asking the API", async () => {
    reply("ListWebhooks", ok({ webhooks: [], eventTypes: types, enabled: true }));
    renderWithClient(<Webhooks orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Endpoint URL"), { target: { value: "http://hooks.example.com/" } });
    fireEvent.click(screen.getByRole("button", { name: "Add endpoint" }));
    expect(await screen.findByText("Use an https:// URL.")).toBeTruthy();
    expect(bodies.CreateWebhook).toBeUndefined();
  });

  it("says why the API refused a URL", async () => {
    reply("ListWebhooks", ok({ webhooks: [], eventTypes: types, enabled: true }));
    reply("CreateWebhook", { status: 400, body: { code: "invalid_argument", message: "invalid argument: webhook URL refused: use port 443" } });
    renderWithClient(<Webhooks orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Endpoint URL"), { target: { value: "https://10.0.0.1:8443/" } });
    fireEvent.click(screen.getByRole("button", { name: "Add endpoint" }));
    expect(await screen.findByText(/PatchPilot can't send to this URL/)).toBeTruthy();
    // Editing clears the refusal before blur, so the form doesn't shift under the next click.
    fireEvent.change(screen.getByLabelText("Endpoint URL"), { target: { value: "https://hooks.example.com/" } });
    expect(screen.queryByText(/PatchPilot can't send to this URL/)).toBeNull();
  });

  it("lists endpoints by URL with their deliveries, and tests, redelivers and rotates", async () => {
    reply("ListWebhooks", ok({ webhooks: [hook], eventTypes: types, enabled: true }));
    reply("ListWebhookDeliveries", ok({ deliveries: [delivered, failed] }));
    reply("SendTestWebhook", ok({}));
    reply("RedeliverWebhook", ok({}));
    reply("RotateWebhookSecret", ok({ webhook: hook, secret: "ppwh_rotated-secret" }));
    renderWithClient(<Webhooks orgId="o1" />);
    expect(await screen.findByText(hook.url)).toBeTruthy();
    expect(screen.getByText("Deployment paused · Activations near your limit")).toBeTruthy();
    expect(screen.queryByText(/w-0001|d-0001/)).toBeNull();
    const log = await screen.findByRole("list", { name: "Recent deliveries" });
    expect(within(log).getByText("Delivered")).toBeTruthy();
    expect(within(log).getByText("Failed")).toBeTruthy();
    expect(within(log).getByText(/answered 500/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Send test event" }));
    expect(await screen.findByText(/Test event queued/)).toBeTruthy();
    expect(bodies.SendTestWebhook?.[0]).toEqual({ organizationId: "o1", webhookId: "w-0001" });

    fireEvent.click(within(log).getAllByRole("button", { name: "Redeliver" })[1]!);
    await vi.waitFor(() => expect(bodies.RedeliverWebhook?.[0]).toEqual({ organizationId: "o1", deliveryId: "d-0002" }));

    fireEvent.click(screen.getByRole("button", { name: "Rotate secret" }));
    fireEvent.click(screen.getByRole("button", { name: "Rotate now; the old secret stops working" }));
    expect(await screen.findByDisplayValue("ppwh_rotated-secret")).toBeTruthy();
  });

  it("deletes an endpoint after confirming", async () => {
    reply("ListWebhooks", ok({ webhooks: [hook], eventTypes: types, enabled: true }), ok({ webhooks: [], eventTypes: types, enabled: true }));
    reply("ListWebhookDeliveries", ok({ deliveries: [] }));
    reply("DeleteWebhook", ok({}));
    renderWithClient(<Webhooks orgId="o1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(calls).not.toContain("DeleteWebhook");
    fireEvent.click(screen.getByRole("button", { name: "Delete this endpoint" }));
    expect(await screen.findByText("No endpoints yet.")).toBeTruthy();
    expect(bodies.DeleteWebhook?.[0]).toEqual({ organizationId: "o1", webhookId: "w-0001" });
  });

  it("says when the server has webhooks off", async () => {
    reply("ListWebhooks", ok({ webhooks: [], eventTypes: types, enabled: false }));
    renderWithClient(<Webhooks orgId="o1" />);
    expect(await screen.findByText("Webhooks aren't switched on for this PatchPilot server.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add endpoint" })).toBeNull();
  });
});
