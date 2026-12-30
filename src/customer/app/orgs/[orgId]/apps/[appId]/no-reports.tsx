"use client";

import { Framework, Platform, type App } from "@patchpilot/api/customer";
import { panelClass } from "@patchpilot/ui/page";
import { Activity } from "lucide-react";

import { hasCodeUpdates } from "../../../../framework";
import { CliCommand } from "./cli-command";

type Snippet = { label: string; code: string };

/** What turns reporting on for this app: telemetry in the embedded file for React Native, reportSession() for the data SDKs (ADR-0039). */
export function sessionSnippets(app: Pick<App, "framework" | "platforms">): Snippet[] {
  const has = (p: Platform) => app.platforms.some((x) => x.platform === p);
  if (hasCodeUpdates(app)) {
    const platform = has(Platform.ANDROID) || !has(Platform.IOS) ? "android" : "ios";
    return [{ label: "Terminal", code: `patchpilot embed --telemetry --platform ${platform} --delivery-url <url>` }];
  }
  const kotlin = { label: "Kotlin", code: "lifecycleScope.launch { data.reportSession() }" };
  const swift = { label: "Swift", code: "Task { await PatchPilotData.shared.reportSession() }" };
  if (app.framework === Framework.FLUTTER) return [{ label: "Dart", code: "PatchPilotData.instance.reportSession();" }];
  if (app.framework === Framework.KOTLIN_MULTIPLATFORM) return [kotlin];
  const native = [...(has(Platform.ANDROID) ? [kotlin] : []), ...(has(Platform.IOS) ? [swift] : [])];
  return native.length ? native : [kotlin, swift];
}

/** The empty state of the app's charts: nothing has reported yet, and the one line of code that changes that. */
export function NoReports({ app }: { app: Pick<App, "framework" | "platforms"> }) {
  const snippets = sessionSnippets(app);
  return (
    <div className={`${panelClass} flex gap-4 p-5`}>
      <div aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Activity className="size-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        <div>
          <p className="text-sm font-medium">No device reports yet.</p>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {hasCodeUpdates(app)
              ? "Charts fill in after a build embedded with telemetry checks for an update."
              : "Charts fill in after the app reports a session. Call this once at launch."}
          </p>
        </div>
        <div className="max-w-xl space-y-3">
          {snippets.map((s) => (
            <div key={s.label} className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
              <CliCommand command={s.code} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
