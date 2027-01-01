"use client";

import { SelectField } from "@patchpilot/ui/select-field";
import { Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { orgKeys } from "../../../../queries";
import { DeviceText } from "../device-text";
import { MonitoringLoadState } from "../monitoring-load-state";
import { flameBars, flameDepth } from "./flame-rules";

const num = "px-4 py-2.5 text-right font-mono text-[13px] whitespace-nowrap tabular-nums";
const th = "px-4 py-2 font-medium";
const rowPx = 22;

/** One profile as a flame graph: time left to right, callers above callees, the app's own frames in the accent color. */
function FlameGraph({ orgId, appId, id }: { orgId: string; appId: string; id: string }) {
  const p = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "profile", id],
    queryFn: () => api.monitoring.getPerformanceProfile({ organizationId: orgId, appId, id }),
    staleTime: Infinity,
  });
  if (p.isPending) return <Loading label="Loading the profile…" shape="text" />;
  if (p.isError) return <MonitoringLoadState error={p.error} what="this profile" missing="Profile not found." onRetry={() => void p.refetch()} retrying={p.isFetching} />;
  const bars = flameBars(p.data.frames, p.data.samples);
  const total = Math.max(1, ...bars.filter((b) => b.depth === 0).map((b) => b.start + b.width));
  return (
    <div className="overflow-x-auto rounded-md border bg-card p-3">
      <div role="list" aria-label="Flame graph" className="relative min-w-[36rem]" style={{ height: flameDepth(bars) * rowPx }}>
        {bars.map((b, i) => (
          <div
            key={i}
            role="listitem"
            title={`${b.name} · ${b.width} ms`}
            aria-label={`${b.name}, ${b.width} ms`}
            className={`absolute overflow-hidden rounded-[3px] px-1.5 font-mono text-[11px] leading-5 whitespace-nowrap ${b.inApp ? "bg-primary/80 text-primary-foreground" : "bg-chart-1/70 text-white"}`}
            style={{ left: `${(100 * b.start) / total}%`, width: `calc(${(100 * b.width) / total}% - 1px)`, top: b.depth * rowPx, height: rowPx - 2 }}
          >
            {b.name}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Profiles (ADR-0058): Android's main thread sampled while sampled screens load. The functions with the most self time
 * across a screen's newest profiles, the profiles themselves, and one opened as a flame graph.
 */
export function ProfilesSection({ orgId, appId, days }: { orgId: string; appId: string; days: number }) {
  const [screen, setScreen] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const span = Math.min(30, days);
  const data = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "profiles", screen, span],
    queryFn: () => api.monitoring.getProfiles({ organizationId: orgId, appId, screen, days: span }),
  });
  const allScreens = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "profiles", "", span],
    queryFn: () => api.monitoring.getProfiles({ organizationId: orgId, appId, days: span }),
    enabled: screen !== "",
  });
  const screens = [...new Set((screen ? allScreens.data : data.data)?.profiles.map((p) => p.screen).filter(Boolean) ?? [])].sort();
  let body;
  if (data.isPending) body = <Loading label="Loading profiles…" shape="rows" />;
  else if (data.isError) body = <MonitoringLoadState error={data.error} what="the profiles" missing="App not found." onRetry={() => void data.refetch()} retrying={data.isFetching} />;
  else if (data.data.profiles.length === 0) {
    body = <p className="text-sm text-muted-foreground">No profiles in this period. Turn on profiling under Stability settings; Android apps profile a share of their sampled screen loads.</p>;
  } else {
    const d = data.data;
    body = (
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <section aria-label="Most self time" className="min-w-0 overflow-x-auto rounded-md border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className={th}>Function (self time)</th>
                  <th className={`${th} text-right`}>Self</th>
                  <th className={`${th} text-right`}>Share</th>
                </tr>
              </thead>
              <tbody>
                {d.functions.map((f) => (
                  <tr key={`${f.function}-${f.module}`} className="border-b last:border-0">
                    <td className={`w-full px-4 py-2.5 font-mono text-[13px] [overflow-wrap:anywhere] ${f.inApp ? "font-semibold" : "text-muted-foreground"}`}>
                      <DeviceText>{f.function}</DeviceText>
                    </td>
                    <td className={num}>{f.selfMs} ms</td>
                    <td className={num}>{d.totalMs ? `${Math.round((100 * f.selfMs) / d.totalMs)}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section aria-label="Profiles" className="min-w-0 overflow-x-auto rounded-md border bg-card">
            <ul className="divide-y text-sm">
              {d.profiles.map((p) => {
                const at = formatRelative(p.time);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={open === p.id}
                      onClick={() => setOpen(open === p.id ? null : p.id)}
                      className={`flex w-full flex-wrap items-baseline justify-between gap-x-3 px-4 py-2.5 text-left hover:bg-accent ${open === p.id ? "bg-muted/60" : ""}`}
                    >
                      <DeviceText className="min-w-0 truncate font-medium">{p.screen || "Screen"}</DeviceText>
                      <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
                        {p.durationMs} ms · {p.appVersion} ({p.appBuild}){at ? ` · ${at.text}` : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
        {open ? <FlameGraph orgId={orgId} appId={appId} id={open} /> : <p className="text-sm text-muted-foreground">Pick a profile to see it as a flame graph.</p>}
      </div>
    );
  }
  return (
    <section aria-labelledby="profiles-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="profiles-title" className="text-sm font-semibold">
            Profiles
          </h2>
          <p className="text-xs text-muted-foreground">Android only: the main thread every 10 ms while a profiled screen loads, over the last {span} days.</p>
        </div>
        {screens.length > 0 || screen ? (
          <SelectField
            label="Screen"
            className="w-48"
            value={screen || "all"}
            onValueChange={(v) => {
              setOpen(null);
              setScreen(v === "all" ? "" : v);
            }}
            options={[{ value: "all", label: "All screens" }, ...screens.map((s) => ({ value: s, label: s }))]}
          />
        ) : null}
      </div>
      {body}
    </section>
  );
}
