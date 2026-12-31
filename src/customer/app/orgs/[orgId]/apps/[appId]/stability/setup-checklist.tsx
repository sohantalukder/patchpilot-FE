"use client";

import { Platform, type App, type MonitoringSetup } from "@patchpilot/api/customer";
import { panelClass } from "@patchpilot/ui/page";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { formatRelative } from "../../../../../dates";
import { CliCommand } from "../cli-command";
import { PlatformTabs } from "../platform-tabs";
import { MonitoringSwitch } from "./monitoring-switch";
import { embedCommand, nextStep, setupSteps, startCode, type StepKey } from "./setup-steps";
import { mapStatus, otaMapsNote, shortBundle, uploadMapCommand } from "./source-map-rules";

type Props = {
  orgId: string;
  app: Pick<App, "id" | "framework" | "platforms">;
  setup: MonitoringSetup;
  canEdit: boolean;
};

/** The Setup checklist: each step turns green when the ingest server has seen it; the next step shows how. */
export function SetupChecklist({ orgId, app, setup, canEdit }: Props) {
  const steps = setupSteps(setup, app.framework);
  const next = nextStep(steps);
  const platforms = app.platforms.length > 0 ? app.platforms.map((p) => p.platform) : [Platform.ANDROID, Platform.IOS];
  const when = {
    on: undefined,
    sdk: formatRelative(setup.sdkSeenTime)?.text,
    consent: setup.firstRecordDay ? `first record on ${setup.firstRecordDay}` : undefined,
    test: formatRelative(setup.testErrorTime)?.text,
    symbols: setup.newestBundleSha256 ? `bundle ${shortBundle(setup.newestBundleSha256)}` : undefined,
  } satisfies Record<StepKey, string | undefined>;
  const body: Record<StepKey, ReactNode> = {
    on: (
      <>
        <p className="text-sm text-muted-foreground">
          PatchPilot then stores your users&apos; logs, errors and sessions once their device has consent. You disclose this in your app and get consent where the law needs it.
        </p>
        <MonitoringSwitch orgId={orgId} appId={app.id} monitoring={setup.monitoring} canEdit={canEdit} />
      </>
    ),
    sdk: (
      <PlatformTabs platforms={platforms} id="monitor-setup">
        {(platform) => (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Write the embedded file into your build, then start the SDK when the app launches.</p>
            <CliCommand command={embedCommand(app.framework, platform)} />
            <CliCommand command={startCode(app.framework, platform)} />
          </div>
        )}
      </PlatformTabs>
    ),
    consent: <p className="text-sm text-muted-foreground">Devices hold records until your app calls setConsent with granted. Grant it on a test device.</p>,
    test: <p className="text-sm text-muted-foreground">Call sendTestError once. This step turns green when the error arrives, usually within seconds.</p>,
    symbols: (
      <>
        {setup.newestBundleSha256 ? (
          <p className="text-sm text-muted-foreground">
            Newest bundle{" "}
            <span className="font-mono text-[13px] text-foreground" title={setup.newestBundleSha256}>
              {shortBundle(setup.newestBundleSha256)}
            </span>
            {setup.newestBundleAppVersion ? (
              <>
                {" "}
                in app version <span className="font-mono text-[13px] text-foreground">{setup.newestBundleAppVersion}</span>
              </>
            ) : null}
            . Its map: {mapStatus(setup.newestBundleMap).label.toLowerCase()}. Upload the map built with this bundle so its errors show your files and lines.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            No bundle reported yet. A release build reports the bundle it runs with each error; debug builds don&apos;t. Upload the map from your release build, then
            send an error from it.
          </p>
        )}
        <PlatformTabs platforms={platforms} id="monitor-maps">
          {(platform) => <CliCommand command={uploadMapCommand(platform === Platform.IOS ? "ios" : "android")} />}
        </PlatformTabs>
        <p className="text-sm text-muted-foreground">{otaMapsNote}</p>
      </>
    ),
  };

  return (
    <ol className={`${panelClass} divide-y`}>
      {steps.map((s, i) => (
        <li key={s.key} className="flex gap-3 p-4" aria-current={s.key === next ? "step" : undefined}>
          <span
            aria-hidden
            className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
              s.done ? "bg-brand text-white" : s.key === next ? "border-2 border-brand text-foreground" : "border text-muted-foreground"
            }`}
          >
            {s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-sm font-medium">
              {s.title}
              <span className="sr-only">{s.done ? " (done)" : " (not done)"}</span>
              {s.done && when[s.key] ? <span className="ml-2 font-normal text-muted-foreground">{when[s.key]}</span> : null}
            </p>
            {s.key === next ? body[s.key] : s.key === "on" && canEdit ? <MonitoringSwitch orgId={orgId} appId={app.id} monitoring={setup.monitoring} canEdit /> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
