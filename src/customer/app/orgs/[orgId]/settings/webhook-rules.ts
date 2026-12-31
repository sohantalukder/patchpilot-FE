/** label is shown inside its group; name, when the label needs the group to make sense, everywhere else. */
type EventInfo = { type: string; label: string; hint: string; name?: string };

/** Alert events in plain words, grouped as the webhook form and the notification settings show them (ADR-0026, ADR-0031). */
export const eventGroups: { title: string; events: EventInfo[] }[] = [
  {
    title: "Deployments",
    events: [
      { type: "deployment.approval_requested", label: "Waiting for approval", name: "Deployment waiting for approval", hint: "A deployment needs an approver before it rolls out." },
      { type: "deployment.approved", label: "Approved", name: "Deployment approved", hint: "A teammate approved a deployment." },
      { type: "deployment.published", label: "Rollout step went live", name: "Deployment rollout step went live", hint: "More installs can now get the update." },
      { type: "deployment.paused", label: "Paused", name: "Deployment paused", hint: "Someone paused a rollout." },
      { type: "deployment.resumed", label: "Resumed", name: "Deployment resumed", hint: "A paused rollout started again." },
      { type: "deployment.withdrawn", label: "Withdrawn", name: "Deployment withdrawn", hint: "An update was pulled from installs." },
    ],
  },
  {
    title: "Rollout safety",
    events: [
      { type: "guardrail.paused", label: "Guardrail paused a rollout", hint: "The rollback rate crossed your limit." },
      { type: "deployment.held", label: "Held by PatchPilot", hint: "Our team paused a rollout during an incident." },
      { type: "deployment.released", label: "Hold released", hint: "Our team lifted that pause." },
    ],
  },
  {
    title: "Stability",
    events: [{ type: "issue.created", label: "New issue", name: "New stability issue", hint: "A verified error from your app opened a new issue. The alert never carries the error message." }],
  },
  {
    title: "Plan usage",
    events: [{ type: "quota.threshold", label: "Activations near your limit", hint: "This month reached 80% or 100% of your plan." }],
  },
  {
    title: "App stores",
    events: [
      { type: "store.uploaded", label: "Build uploaded", hint: "A build reached Google Play or App Store Connect." },
      { type: "store.promoted", label: "Build promoted", hint: "A build moved to another track." },
      { type: "store.rollout_changed", label: "Store rollout changed", hint: "The staged or phased rollout percentage changed." },
      { type: "store.halted", label: "Store rollout paused", hint: "The rollout stopped in the store." },
      { type: "store.completed", label: "Store rollout complete", hint: "The build is out to everyone." },
      { type: "store.submitted", label: "Sent for review", hint: "A build went to App Review." },
      { type: "store.synced", label: "Store status changed", hint: "The store reported a new status (checked every 30 minutes)." },
    ],
  },
];

const known = new Map(eventGroups.flatMap((g) => g.events.map((e) => [e.type, e.name ?? e.label] as const)));

/** An event type in words; the test event and types this console doesn't know yet get readable fallbacks. */
export const eventLabel = (type: string) =>
  known.get(type) ?? (type === "webhook.test" ? "Test event" : type.replace(/[._]/g, " ").replace(/^\w/, (c) => c.toUpperCase()));

/** The form's groups limited to the types the API offers, plus any it offers that the console doesn't describe yet. */
export function offeredGroups(offered: string[]) {
  const groups = eventGroups.map((g) => ({ ...g, events: g.events.filter((e) => offered.includes(e.type)) })).filter((g) => g.events.length > 0);
  const described = new Set(eventGroups.flatMap((g) => g.events.map((e) => e.type)));
  const other = offered.filter((t) => !described.has(t)).map((type) => ({ type, label: eventLabel(type), hint: "" }));
  return other.length ? [...groups, { title: "Other", events: other }] : groups;
}

/** What a new endpoint subscribes to unless the person changes it. */
export const defaultEvents = ["deployment.paused", "guardrail.paused", "deployment.held", "quota.threshold"];

type Tone = "success" | "warning" | "danger" | "neutral";

/** A delivery's state in words. */
export function deliveryStatus(state: string, attempts: number): { label: string; tone: Tone } {
  switch (state) {
    case "succeeded":
      return { label: "Delivered", tone: "success" };
    case "failed":
      return { label: "Failed", tone: "danger" };
    case "sending":
      return { label: "Sending", tone: "neutral" };
    default:
      return attempts === 0 ? { label: "Queued", tone: "neutral" } : { label: "Retrying", tone: "warning" };
  }
}

/** Checks the URL in the browser for the obvious mistakes; the API applies the full rules. */
export function urlError(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return "Enter the URL that should receive the alerts.";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "Enter a full URL, starting with https://.";
  }
  if (url.protocol !== "https:") return "Use an https:// URL.";
  if (url.username || url.password) return "Leave the user name and password out of the URL.";
  return undefined;
}
