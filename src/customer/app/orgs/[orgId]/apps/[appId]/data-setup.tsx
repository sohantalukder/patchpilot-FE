"use client";

import { Platform, type App } from "@patchpilot/api/customer";

import { CliCommand } from "./cli-command";
import { dataSetupSteps } from "./data-setup-rules";
import { PlatformTabs } from "./platform-tabs";

/** The CLI steps for a non-React Native app, one tab per platform the app is registered for. */
export function DataSetup({ app }: { app: Pick<App, "framework" | "platforms" | "slug"> }) {
  const platforms = app.platforms.length > 0 ? app.platforms.map((p) => p.platform) : [Platform.ANDROID, Platform.IOS];
  return (
    <PlatformTabs platforms={platforms} id="data-setup">
      {(platform) => (
        <ol className="space-y-5 text-left">
          {dataSetupSteps(app.framework, platform, app.slug).map((s, i) => (
            <li key={s.title} className="space-y-2">
              <p className="text-sm font-medium">
                <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}.</span>
                {s.title}
              </p>
              {s.note ? <p className="text-sm text-muted-foreground">{s.note}</p> : null}
              <CliCommand command={s.command} />
            </li>
          ))}
        </ol>
      )}
    </PlatformTabs>
  );
}
