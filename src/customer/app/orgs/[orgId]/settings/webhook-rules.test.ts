import { describe, expect, it } from "vitest";

import { deliveryStatus, eventLabel, urlError } from "./webhook-rules";

describe("webhook rules", () => {
  it("names event types and keeps unknown ones as they are", () => {
    expect(eventLabel("guardrail.paused")).toBe("Guardrail paused a rollout");
    expect(eventLabel("deployment.renamed")).toBe("deployment.renamed");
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
