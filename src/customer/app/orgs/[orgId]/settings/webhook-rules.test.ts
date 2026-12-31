import { describe, expect, it } from "vitest";

import { deliveryStatus, eventLabel, offeredGroups, urlError } from "./webhook-rules";

describe("webhook rules", () => {
  it("names event types in words, unknown ones too", () => {
    expect(eventLabel("guardrail.paused")).toBe("Guardrail paused a rollout");
    expect(eventLabel("deployment.approved")).toBe("Deployment approved");
    expect(eventLabel("store.rollout_changed")).toBe("Store rollout changed");
    expect(eventLabel("deployment.renamed")).toBe("Deployment renamed");
    expect(eventLabel("webhook.test")).toBe("Test event");
    expect(eventLabel("issue.created")).toBe("New stability issue");
  });

  it("groups the offered events and keeps undescribed ones in Other", () => {
    const groups = offeredGroups(["deployment.paused", "issue.created", "store.synced", "store.recalled"]);
    expect(groups.map((g) => [g.title, g.events.map((e) => e.type)])).toEqual([
      ["Deployments", ["deployment.paused"]],
      ["Stability", ["issue.created"]],
      ["App stores", ["store.synced"]],
      ["Other", ["store.recalled"]],
    ]);
  });

  it("puts delivery states in words", () => {
    expect(deliveryStatus("succeeded", 1).label).toBe("Delivered");
    expect(deliveryStatus("pending", 0).label).toBe("Queued");
    expect(deliveryStatus("pending", 3)).toEqual({ label: "Retrying", tone: "warning" });
    expect(deliveryStatus("failed", 8).tone).toBe("danger");
  });

  it("refuses URLs the API would refuse for sure", () => {
    expect(urlError("")).toMatch(/Enter the URL/);
    expect(urlError("hooks.example.com")).toMatch(/full URL/);
    expect(urlError("http://hooks.example.com/x")).toBe("Use an https:// URL.");
    expect(urlError("https://u:p@hooks.example.com/")).toMatch(/user name/);
    expect(urlError(" https://hooks.example.com/patchpilot ")).toBeUndefined();
  });
});
