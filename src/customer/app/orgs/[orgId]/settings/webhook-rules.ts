/** What each alert webhook event type means, in the API's display order (ADR-0026). */
export const eventLabels: Record<string, string> = {
  "deployment.approved": "Deployment approved",
  "deployment.published": "Rollout step published",
  "deployment.paused": "Deployment paused",
  "deployment.resumed": "Deployment resumed",
  "deployment.withdrawn": "Deployment withdrawn",
  "deployment.held": "Held by PatchPilot",
  "deployment.released": "PatchPilot hold released",
  "guardrail.paused": "Guardrail paused a rollout",
  "quota.threshold": "Activations at 80% and 100% of the plan",
  "webhook.test": "Test event",
};

export const eventLabel = (type: string) => eventLabels[type] ?? type;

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
