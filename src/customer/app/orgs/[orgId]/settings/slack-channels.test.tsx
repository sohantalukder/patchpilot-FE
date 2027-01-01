import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { isSlackHook, SlackChannels } from "./slack-channels";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const hook = "https://hooks.slack.com/services/T000/B000/abcdefghijklmnop";

describe("SlackChannels", () => {
  it("accepts only Slack incoming-webhook URLs", () => {
    expect(isSlackHook(hook)).toBe(true);
    expect(isSlackHook("https://evil.example.com/services/T000/B000/abcdefghij")).toBe(false);
    expect(isSlackHook("http://hooks.slack.com/services/T000/B000/abcdefghij")).toBe(false);
  });

  it("adds a channel, clears the URL and lists it by name only", async () => {
    reply("ListSlackChannels", ok({ channels: [] }), ok({ channels: [{ id: "s1", name: "#mobile", createTime: "2027-01-01T06:00:00Z" }] }));
    reply("CreateSlackChannel", ok({ channel: { id: "s1", name: "#mobile" } }));
    renderWithClient(<SlackChannels orgId="o1" />);
    expect(await screen.findByText("No Slack channels yet.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "#mobile" } });
    fireEvent.change(screen.getByLabelText("Incoming-webhook URL"), { target: { value: "https://example.com/x" } });
    expect(screen.getByText("It starts with https://hooks.slack.com/services/")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Add channel" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Incoming-webhook URL"), { target: { value: hook } });
    fireEvent.click(screen.getByRole("button", { name: "Add channel" }));
    await waitFor(() => expect(bodies.CreateSlackChannel?.[0]).toEqual({ organizationId: "o1", name: "#mobile", url: hook }));
    expect(await screen.findByText("#mobile")).toBeTruthy();
    expect((screen.getByLabelText("Incoming-webhook URL") as HTMLInputElement).value).toBe("");
    expect(document.body.textContent).not.toContain("hooks.slack.com/services/T000");
  });
});
