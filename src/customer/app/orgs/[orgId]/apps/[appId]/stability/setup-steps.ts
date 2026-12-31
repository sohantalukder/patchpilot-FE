import { Framework, Platform, type MonitoringSetup } from "@patchpilot/api/customer";

export type StepKey = "on" | "sdk" | "consent" | "test" | "symbols";

export type SetupStep = { key: StepKey; title: string; done: boolean };

/**
 * The Setup checklist (ADR-0036 §7), each step done from what the ingest server stored. Devices send records only
 * after consent, so the first stored record is the consent step. React Native apps add a fifth step: the newest
 * reported bundle has a ready source map.
 */
export function setupSteps(
  s: Pick<MonitoringSetup, "monitoring" | "sdkSeenTime" | "firstRecordDay" | "testErrorTime" | "newestBundleMap">,
  framework?: Framework,
): SetupStep[] {
  const steps: SetupStep[] = [
    { key: "on", title: "Turn monitoring on", done: s.monitoring === "on" },
    { key: "sdk", title: "Add the SDK to your app", done: s.sdkSeenTime !== undefined },
    { key: "consent", title: "Grant consent on a device", done: s.firstRecordDay !== "" },
    { key: "test", title: "Send a test error", done: s.testErrorTime !== undefined },
  ];
  if (framework === Framework.REACT_NATIVE) steps.push({ key: "symbols", title: "Upload source maps", done: s.newestBundleMap === "ready" });
  return steps;
}

/** The first step not done, or undefined when setup is complete. */
export function nextStep(steps: SetupStep[]): StepKey | undefined {
  return steps.find((s) => !s.done)?.key;
}

/** Where each framework's build reads PatchPilotMonitor.embedded.json from (the SDK READMEs say the same). */
const embeddedPath: Record<number, { android: string; ios: string }> = {
  [Framework.REACT_NATIVE]: { android: "android/app/src/main/assets/PatchPilotMonitor.embedded.json", ios: "ios/<App>/PatchPilotMonitor.embedded.json" },
  [Framework.FLUTTER]: { android: "android/app/src/main/assets/PatchPilotMonitor.embedded.json", ios: "ios/Runner/PatchPilotMonitor.embedded.json" },
  [Framework.KOTLIN_MULTIPLATFORM]: { android: "androidApp/src/main/assets/PatchPilotMonitor.embedded.json", ios: "iosApp/iosApp/PatchPilotMonitor.embedded.json" },
  [Framework.NATIVE]: { android: "app/src/main/assets/PatchPilotMonitor.embedded.json", ios: "PatchPilotMonitor.embedded.json" },
};

/** The CLI command that writes the embedded file for one platform. */
export function embedCommand(framework: Framework, platform: Platform): string {
  const p = platform === Platform.IOS ? "ios" : "android";
  const paths = embeddedPath[framework] ?? embeddedPath[Framework.NATIVE]!;
  return `patchpilot monitor embed --platform ${p} --ingest-url <ingest URL> --channel production --out ${p === "ios" ? paths.ios : paths.android}`;
}

/** The calls that start monitoring, record consent and send the test error, in the app's language. */
export function startCode(framework: Framework, platform: Platform): string {
  if (framework === Framework.REACT_NATIVE) {
    return `import { Monitor } from "@sohantalukder/patchpilot-react-native-monitor";\n\nMonitor.start();                 // at the top of index.js\nMonitor.setConsent("granted");   // once the user agrees\nMonitor.sendTestError();`;
  }
  if (framework === Framework.FLUTTER) {
    return `import 'package:patchpilot_monitor/patchpilot_monitor.dart';\n\nawait Monitor.start();                 // in main(), before runApp\nMonitor.setConsent(Consent.granted);   // once the user agrees\nMonitor.sendTestError();`;
  }
  if (platform === Platform.IOS) {
    return `import PatchPilotMonitor\n\nPatchPilotMonitor.start()                 // in didFinishLaunching\nPatchPilotMonitor.setConsent(.granted)    // once the user agrees\nPatchPilotMonitor.sendTestError()`;
  }
  return `import dev.patchpilot.monitor.*\n\nPatchPilotMonitor.start(this)                  // in Application.onCreate\nPatchPilotMonitor.setConsent(Consent.GRANTED)  // once the user agrees\nPatchPilotMonitor.sendTestError()`;
}
