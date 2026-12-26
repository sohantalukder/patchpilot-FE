import { Platform, type StoreActionInput, type StoreRelease } from "@patchpilot/api/customer";

import { parsePercent } from "../deployment-rules";
import { versionCodes, type StoreOp } from "./store-rules";

export type ActionForm = { percent: string; priority: string; phased: boolean };

export type ActionFields = Omit<StoreActionInput, "$typeName" | "$unknown">;

/** Whether an op asks for a rollout share: required for rollout and resume, optional (staged) for promote. */
export function asksPercent(op: StoreOp): boolean {
  return op === "rollout" || op === "resume" || op === "promote";
}

/** The form's starting values for a release: its current share, no priority, a phased release on. */
export function initialForm(r: Pick<StoreRelease, "rolloutFraction">, op: StoreOp): ActionForm {
  const share = r.rolloutFraction > 0 && op !== "promote" ? String(Math.round(r.rolloutFraction * 10000) / 100) : "";
  return { percent: share, priority: "", phased: true };
}

/**
 * The store change for a release, op and form, or why the form can't make one. A staged Play share must be above
 * 0% and below 100% (100% is Complete). The API checks it all again.
 */
export function buildAction(r: Pick<StoreRelease, "platform" | "track" | "build" | "version" | "rolloutFraction">, op: StoreOp, form: ActionForm): { action: ActionFields } | { error: string } {
  const base = { platform: r.platform, op, track: "", versionCodes: [] as bigint[], userFraction: 0, hasInAppUpdatePriority: false, inAppUpdatePriority: 0, appVersion: r.version, build: "", phased: false };
  if (r.platform === Platform.IOS) {
    return { action: { ...base, build: op === "submit" ? r.build : "", phased: op === "submit" && form.phased } };
  }
  const action = { ...base, track: op === "promote" ? "production" : r.track, versionCodes: versionCodes(r.build) };
  if (op === "halt") return { action: { ...action, userFraction: r.rolloutFraction } };
  if (op === "complete") return { action };
  if (op === "promote" && form.percent.trim() === "") {
    return { action: { ...action, ...priority(form.priority) } };
  }
  const p = parsePercent(form.percent);
  if ("error" in p) return { error: p.error };
  if (p.bp >= 10000) return { error: op === "promote" ? "Leave it empty to release to everyone." : "Use Complete rollout to reach everyone." };
  return { action: { ...action, userFraction: p.bp / 10000, ...(op === "promote" ? priority(form.priority) : {}) } };
}

function priority(text: string) {
  return text === "" ? {} : { hasInAppUpdatePriority: true, inAppUpdatePriority: Number(text) };
}
