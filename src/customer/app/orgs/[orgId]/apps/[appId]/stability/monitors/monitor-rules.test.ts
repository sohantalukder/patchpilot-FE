import type { MonitorFields, MonitorFiring } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { conditionText, draftOf, draftProblem, fieldsOf, firingSent, firingWhat, minutesLabel, statusOf, targetText } from "./monitor-rules";

const issueFields = {
  name: "New and regressed",
  kind: "issue",
  issue: { triggers: ["new", "frequency"], eventCount: 100, eventHours: 1, userCount: 0, userDays: 0, priorities: ["high"], platform: "ios", unhandledOnly: true },
  emailTo: ["m1"],
  webhookIds: [],
  slackIds: ["s1"],
  pauseDeployments: false,
  quietMinutes: 30,
  muted: false,
} as unknown as MonitorFields;

const crashFree = {
  name: "Crash-free",
  kind: "metric",
  metric: { dataset: "sessions", measure: "crash_free", query: "channel:production", windowMinutes: 60, above: false, critical: 98, warning: 99, minRows: 200 },
  emailTo: [],
  webhookIds: [],
  slackIds: [],
  pauseDeployments: true,
  quietMinutes: 30,
  muted: false,
} as unknown as MonitorFields;

describe("monitor rules", () => {
  it("words windows", () => {
    expect([5, 60, 360, 1440, 10080].map(minutesLabel)).toEqual(["5 minutes", "1 hour", "6 hours", "24 hours", "7 days"]);
  });

  it("describes a condition in one line", () => {
    expect(conditionText(issueFields)).toBe("A new issue opens, or seen 100 times in 1 hour · high priority, iOS, unhandled");
    expect(conditionText(crashFree)).toBe("Crash-free sessions below 98.0% over 1 hour · channel:production");
  });

  it("gives every status a word, muted first", () => {
    expect(statusOf({ level: "critical", fields: crashFree })).toEqual({ label: "Critical", tone: "danger" });
    expect(statusOf({ level: "ok", fields: crashFree })).toEqual({ label: "OK", tone: "success" });
    expect(statusOf({ level: "ok", fields: issueFields })).toEqual({ label: "Active", tone: "success" });
    expect(statusOf({ level: "critical", fields: { ...crashFree, muted: true } })).toEqual({ label: "Muted", tone: "neutral" });
  });

  it("names targets and marks removed ones", () => {
    const t = { members: [{ id: "m1", name: "Ana" }], webhooks: [], slack: [] } as never;
    expect(targetText(issueFields, t)).toBe("Slack (removed), Email Ana");
    expect(targetText(crashFree, t)).toBe("pauses deployments");
    expect(targetText({ emailTo: [], webhookIds: [], slackIds: [], pauseDeployments: false }, t)).toBe("No one");
  });

  it("describes firings", () => {
    const f = { monitorKind: "metric", level: "critical", value: 97.125, sent: 2, quiet: false, paused: [{ updateNumber: 12, channel: "production" }] } as unknown as MonitorFiring;
    expect(firingWhat(f, "crash_free")).toBe("97.1%");
    expect(firingSent(f)).toBe("Sent to 2, paused Update #12 on production");
    expect(firingSent({ sent: 0, quiet: true, paused: [] })).toBe("Held by the quiet period");
    expect(firingWhat({ monitorKind: "issue", reason: "regressed", issueNumber: 7, issueType: "StateError" } as unknown as MonitorFiring)).toBe("Regressed: #7 StateError");
  });

  it("round-trips a monitor through the editor and drops what its kind doesn't use", () => {
    const d = draftOf({ fields: crashFree } as never);
    expect(draftProblem(d)).toBe("");
    expect(fieldsOf(d)).toMatchObject({ kind: "metric", pauseDeployments: true, metric: { critical: 98, warning: 99, resolve: undefined, minRows: 200 } });
    const issue = fieldsOf({ ...draftOf({ fields: issueFields } as never), triggers: ["new"] });
    expect(issue).toMatchObject({ pauseDeployments: false, issue: { triggers: ["new"], eventCount: 0, eventHours: 0 } });
  });

  it("explains what keeps a draft from saving", () => {
    const d = draftOf();
    expect(draftProblem(d)).toBe("Give the monitor a name.");
    expect(draftProblem({ ...d, name: "x", triggers: [] })).toBe("Choose at least one trigger.");
    expect(draftProblem({ ...d, name: "x", triggers: ["frequency"], eventHours: "500" })).toMatch(/1 to 168 hours/);
    expect(draftProblem({ ...d, name: "x", kind: "metric", critical: "" })).toBe("Set the critical level.");
  });
});
