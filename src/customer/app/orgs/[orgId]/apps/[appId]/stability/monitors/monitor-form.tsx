"use client";

import type { Monitor, MonitorTarget } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { routes } from "../../../../../../routes";
import { orgKeys } from "../../../../queries";
import { datasetOf } from "../explore/explore-fields";
import { MetricPreview } from "./metric-preview";
import { draftOf, draftProblem, fieldsOf, minutesLabel, monitorDatasets, quietPeriods, triggers, windows, type MonitorDraft } from "./monitor-rules";
import { targetsKey } from "./monitors-page";

/** One numbered step of the editor. */
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-4 rounded-md border bg-card p-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
        <span aria-hidden="true" className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-xs">
          {n}
        </span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

/** A checkbox with its label, at a 44px touch height. */
function Check({ checked, onChange, children, disabled }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-2.5">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(v) => onChange(v === true)} />
      <label htmlFor={id} className="text-sm">
        {children}
      </label>
    </div>
  );
}

/** A small number input inline with text. */
function NumberInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <input aria-label={label} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-24 rounded-md border border-input bg-background px-2.5 font-mono text-sm" />;
}

const toggle = (list: string[], v: string, on: boolean) => (on ? [...list, v] : list.filter((x) => x !== v));

/** The members, Slack channels and webhook endpoints a monitor can send to, as checkboxes. */
function Targets({ draft, set, targets }: { draft: MonitorDraft; set: (d: Partial<MonitorDraft>) => void; targets?: { members: MonitorTarget[]; webhooks: MonitorTarget[]; slack: MonitorTarget[] } }) {
  const group = (title: string, list: MonitorTarget[] | undefined, key: "emailTo" | "slackIds" | "webhookIds", empty: string) => (
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {list?.length ? (
        list.map((t) => (
          <Check key={t.id} checked={draft[key].includes(t.id)} onChange={(on) => set({ [key]: toggle(draft[key], t.id, on) })}>
            {t.name}
          </Check>
        ))
      ) : (
        <p className="py-2 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {group("Slack", targets?.slack, "slackIds", "No channels. Owners and admins add them in Settings › Webhooks.")}
      {group("Email", targets?.members, "emailTo", "No members can see monitoring.")}
      {group("Webhooks", targets?.webhooks, "webhookIds", "No endpoints. Owners and admins add them in Settings › Webhooks.")}
    </div>
  );
}

/**
 * Creates a monitor, or edits one (its kind stays). Four steps, as in Sentry's editor: what to watch, when to fire,
 * who to tell, and its name with a quiet period. A number monitor shows its measure over the last 2 days against the
 * levels. The API checks every rule again; its message shows by the Save button.
 */
export function MonitorForm({ orgId, appId, monitor }: { orgId: string; appId: string; monitor?: Monitor }) {
  const router = useRouter();
  const client = useQueryClient();
  const [draft, setDraft] = useState<MonitorDraft>(() => draftOf(monitor));
  const set = (d: Partial<MonitorDraft>) => setDraft((x) => ({ ...x, ...d }));
  const targets = useQuery({ queryKey: targetsKey(orgId), queryFn: () => api.monitoring.getMonitorTargets({ organizationId: orgId }) });
  const save = useMutation({
    mutationFn: () => {
      const fields = fieldsOf(draft);
      return monitor
        ? api.monitoring.updateMonitor({ organizationId: orgId, appId, id: monitor.id, version: monitor.version, fields }).then((r) => r.monitor)
        : api.monitoring.createMonitor({ organizationId: orgId, appId, fields }).then((r) => r.monitor);
    },
    onSuccess: (m) => {
      void client.invalidateQueries({ queryKey: orgKeys.app(orgId, appId) });
      if (m) router.push(routes.appMonitor(orgId, appId, m.id));
    },
  });
  const problem = draftProblem(draft);
  const [tried, setTried] = useState(false);
  const dataset = datasetOf(draft.dataset);
  const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? undefined : Number(s));

  return (
    <form
      className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!problem) save.mutate();
      }}
    >
      <div className="min-w-0 space-y-4">
        <Step n={1} title={draft.kind === "issue" ? "When an issue" : "What to watch"}>
          <div role="radiogroup" aria-label="Monitor type" className="inline-flex rounded-md border p-0.5">
            {(["issue", "metric"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={draft.kind === k}
                disabled={monitor !== undefined && draft.kind !== k}
                onClick={() => set({ kind: k })}
                className={`min-h-9 rounded px-3 text-sm disabled:opacity-40 ${draft.kind === k ? "bg-muted font-medium" : "text-muted-foreground"}`}
              >
                {k === "issue" ? "Issue" : "Number"}
              </button>
            ))}
          </div>
          {draft.kind === "issue" ? (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Fires for one issue when any of these happens:</p>
              {triggers.map((t) => (
                <div key={t.value} className="flex flex-wrap items-center gap-x-3">
                  <Check checked={draft.triggers.includes(t.value)} onChange={(on) => set({ triggers: toggle(draft.triggers, t.value, on) })}>
                    {t.label}
                  </Check>
                  {t.value === "frequency" && draft.triggers.includes("frequency") ? (
                    <span className="flex items-center gap-2 text-sm">
                      <NumberInput label="Times" value={draft.eventCount} onChange={(v) => set({ eventCount: v })} /> times in
                      <NumberInput label="Hours" value={draft.eventHours} onChange={(v) => set({ eventHours: v })} /> hours
                    </span>
                  ) : null}
                  {t.value === "users" && draft.triggers.includes("users") ? (
                    <span className="flex items-center gap-2 text-sm">
                      <NumberInput label="Installations" value={draft.userCount} onChange={(v) => set({ userCount: v })} /> in
                      <NumberInput label="Days" value={draft.userDays} onChange={(v) => set({ userDays: v })} /> days
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <SelectField label="Dataset" value={draft.dataset} options={monitorDatasets.map((d) => ({ value: d.id, label: d.label }))}
                  onValueChange={(v) => set({ dataset: v, measure: datasetOf(v).measures.some((m) => m.value === draft.measure) ? draft.measure : "count" })} />
                <SelectField label="Measure" value={draft.measure} options={dataset.measures} onValueChange={(v) => set({ measure: v })} />
                <SelectField label="Over" value={String(draft.windowMinutes)} options={windows.map((w) => ({ value: String(w), label: minutesLabel(w) }))} onValueChange={(v) => set({ windowMinutes: Number(v) })} />
              </div>
              <TextField label="Filter" value={draft.query} onChange={(e) => set({ query: e.target.value })} maxLength={500}
                hint="Explore's filter, such as channel:production platform:ios. A channel and platform here also limit the guardrail." />
              <MetricPreview orgId={orgId} appId={appId} dataset={draft.dataset} measure={draft.measure} query={draft.query} critical={num(draft.critical)} warning={num(draft.warning)} />
            </>
          )}
        </Step>

        {draft.kind === "issue" ? (
          <Step n={2} title="If the issue">
            <div className="flex flex-wrap gap-x-6">
              {["high", "medium", "low"].map((p) => (
                <Check key={p} checked={draft.priorities.includes(p)} onChange={(on) => set({ priorities: toggle(draft.priorities, p, on) })}>
                  Is {p} priority
                </Check>
              ))}
              <Check checked={draft.unhandledOnly} onChange={(on) => set({ unhandledOnly: on })}>
                Is unhandled
              </Check>
            </div>
            <SelectField label="Platform" className="max-w-56" value={draft.platform} onValueChange={(v) => set({ platform: v })}
              options={[{ value: "", label: "Any" }, { value: "android", label: "Android" }, { value: "ios", label: "iOS" }]} />
            <p className="text-xs text-muted-foreground">No priority ticked lets every priority through. Ignored and resolved issues never fire.</p>
          </Step>
        ) : (
          <Step n={2} title="When to fire">
            <SelectField label="Fires when the value goes" className="max-w-56" value={draft.above ? "above" : "below"} onValueChange={(v) => set({ above: v === "above" })}
              options={[{ value: "below", label: "Below the levels" }, { value: "above", label: "Above the levels" }]} />
            <div className="grid gap-3 sm:grid-cols-4">
              <TextField label="Critical" inputMode="decimal" value={draft.critical} onChange={(e) => set({ critical: e.target.value })} />
              <TextField label="Warning" inputMode="decimal" value={draft.warning} onChange={(e) => set({ warning: e.target.value })} hint="Optional" />
              <TextField label="Resolve at" inputMode="decimal" value={draft.resolve} onChange={(e) => set({ resolve: e.target.value })} hint="Optional" />
              <TextField label="Minimum sample" inputMode="numeric" value={draft.minRows} onChange={(e) => set({ minRows: e.target.value })} hint={dataset.rows} />
            </div>
            <p className="text-xs text-muted-foreground">
              {draft.measure === "crash_free" ? "Crash-free is a percentage. " : ["avg", "p50", "p95", "max"].includes(draft.measure) ? "Durations are in milliseconds. " : ""}
              Without a resolve level it resolves once the value is back past the first level. A window with fewer rows than the minimum sample keeps the current status.
            </p>
          </Step>
        )}

        <Step n={3} title="Who to tell">
          <Targets draft={draft} set={set} targets={targets.data} />
          {draft.kind === "metric" ? (
            <div className="border-t pt-3">
              <Check checked={draft.pauseDeployments} onChange={(on) => set({ pauseDeployments: on })}>
                Release guardrail: pause the active OTA deployments when critical
              </Check>
              <p className="text-xs text-muted-foreground">It pauses only, on the filter&apos;s channel and platform. It never rolls back, and resuming stays a person&apos;s decision.</p>
            </div>
          ) : null}
        </Step>

        <Step n={4} title="Name and quiet period">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Name" value={draft.name} maxLength={64} onChange={(e) => set({ name: e.target.value })} />
            <SelectField label="Notify at most once every" value={String(draft.quietMinutes)} options={quietPeriods.map((q) => ({ value: String(q), label: minutesLabel(q) }))}
              onValueChange={(v) => set({ quietMinutes: Number(v) })} hint={draft.kind === "issue" ? "Per issue" : "Per level"} />
          </div>
        </Step>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {tried && problem ? (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {problem}
            </p>
          ) : save.isError ? (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {actionErrorMessage(save.error, { aborted: "Someone saved this monitor since you opened it, or the app has 50 monitors. Reload to see the latest." })}
            </p>
          ) : null}
          <Link href={monitor ? routes.appMonitor(orgId, appId, monitor.id) : routes.appMonitors(orgId, appId)} className={buttonClass.secondary}>
            Cancel
          </Link>
          <button type="submit" className={buttonClass.primary} disabled={save.isPending}>
            {save.isPending ? "Saving…" : monitor ? "Save monitor" : "Create monitor"}
          </button>
        </div>
      </div>

      <aside className="space-y-2 rounded-md border bg-card p-4 text-sm">
        <p className="font-semibold">How monitors work</p>
        <p className="text-muted-foreground">Monitors are checked every minute while the app&apos;s monitoring is on, and every firing is kept in History for 90 days.</p>
        {draft.kind === "issue" ? (
          <p className="text-muted-foreground">Each issue fires once per quiet period, so one noisy issue doesn&apos;t hide another. Counts include every error, not only the kept samples.</p>
        ) : (
          <p className="text-muted-foreground">It fires when it turns warning or critical and again when it resolves. Errors are sampled when stored, so watch errors with an issue monitor.</p>
        )}
      </aside>
    </form>
  );
}
