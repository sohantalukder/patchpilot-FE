"use client";

import { BarList, dayLabel, LineChart, type Day } from "@patchpilot/ui/charts";
import { panelClass, Section } from "@patchpilot/ui/page";
import { useState } from "react";

import { shareLines, sharesOn, type Dimension, type Sources } from "./breakdown-rules";
import { percent } from "./insights-rules";
import { Segmented } from "./segmented";
import { colorOf } from "./colors";

const options: [Dimension, string][] = [
  ["platform", "Platform"],
  ["os", "OS version"],
  ["sdk", "SDK version"],
  ["channel", "Channel"],
  ["country", "Country"],
  ["app_version", "App version"],
  ["build", "Native build"],
];

const names: Record<Dimension, string> = { platform: "platform", os: "OS version", sdk: "SDK version", channel: "channel", country: "country", app_version: "app version", build: "native build" };

const empty: Record<Dimension, string> = {
  platform: "No installations reported in this range.",
  os: "No OS versions in this range. React Native SDK 0.2.0 and later and the data SDKs' session reports send them. History starts Oct 1, 2026.",
  sdk: "No SDK versions in this range. React Native SDK 0.2.0 and later and the data SDKs' session reports send them. History starts Oct 1, 2026.",
  channel: "No channels in this range. History starts Oct 1, 2026.",
  country: "No countries in this range. Countries are recorded from Dec 30, 2026, unless the app's Country setting is off.",
  app_version: "No app versions in this range. The Kotlin, Swift and Flutter data SDKs send them with each session report. React Native apps show theirs under Native build.",
  build: "No native builds in this range. Builds are React Native code-update runtimes. Apps that only use the data SDKs show their store version under App version.",
};

/**
 * Installations split by platform, OS version, SDK version, channel, country, app version or native build: every value on the last day
 * with reports, and the largest values over the range. Each installation counts once a day, under its last session.
 */
export function DevicesSection({ src, days, fullDays, partial }: { src: Sources; days: Day[]; fullDays: Day[]; partial: boolean }) {
  const [dimension, setDimension] = useState<Dimension>("platform");
  const complete = sharesOn(dimension, src, fullDays);
  const snapshot = complete.day ? complete : sharesOn(dimension, src, days);
  const when = snapshot.day && `On ${dayLabel(snapshot.day)}${snapshot.day === days.at(-1) && partial ? " so far" : ""} (UTC)`;
  const total = snapshot.rows.reduce((n, r) => n + r.installations, 0);
  const lines = shareLines(dimension, src, days);
  return (
    <Section
      id="devices"
      title="Devices"
      description="Active installations by what they run. Each installation counts once a day, under its last app start."
      action={<Segmented label="Split by" options={options} value={dimension} onChange={setDimension} />}
    >
      <div className={`${panelClass} p-5`}>
        {snapshot.rows.length ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="space-y-3">
              <h3 className="text-sm font-medium">{when}</h3>
              <BarList
                label={`Installations per ${names[dimension]} on ${dayLabel(snapshot.day!)}`}
                limit={8}
                rows={snapshot.rows.map((r) => ({ key: r.key || "unknown", label: r.label, value: r.installations, note: `(${percent(r.installations, total)})` }))}
              />
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Over the range</h3>
              <LineChart
                days={days}
                partial={partial}
                label={`Installations per day by ${names[dimension]}`}
                series={lines.map((l, i) => ({ ...l, color: colorOf(l.key, i) }))}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{empty[dimension]}</p>
        )}
        {dimension === "country" ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Countries come from the address each report arrived from (the address isn&apos;t kept).{" "}
            <a href="https://db-ip.com" className="underline underline-offset-2 hover:text-foreground" target="_blank" rel="noreferrer">
              IP Geolocation by DB-IP
            </a>
          </p>
        ) : null}
      </div>
    </Section>
  );
}
