import { Framework, Platform } from "@patchpilot/api/customer";

export type SetupStep = { title: string; note?: string; command: string };

/** Where each framework's store build reads PatchPilotData.embedded.json from (the SDK guides say the same). */
const embeddedPath: Record<number, { android: string; ios: string; iosNote: string }> = {
  [Framework.FLUTTER]: {
    android: "android/app/src/main/assets/PatchPilotData.embedded.json",
    ios: "ios/Runner/PatchPilotData.embedded.json",
    iosNote: "In Xcode, add the file to the Runner target so it is copied into the app bundle.",
  },
  [Framework.KOTLIN_MULTIPLATFORM]: {
    android: "androidApp/src/main/assets/PatchPilotData.embedded.json",
    ios: "iosApp/iosApp/PatchPilotData.embedded.json",
    iosNote: "In Xcode, add the file to the app target so it is copied into the app bundle.",
  },
  [Framework.NATIVE]: {
    android: "app/src/main/assets/PatchPilotData.embedded.json",
    ios: "PatchPilotData.embedded.json",
    iosNote: "Add the file to your app target in Xcode so it is copied into the app bundle.",
  },
};

/**
 * The CLI steps that take a non-React Native app from nothing to a data rollout on one platform. Schemas are shared by
 * both platforms; the embedded file, revisions and deployments are per platform.
 */
export function dataSetupSteps(framework: Framework, platform: Platform, slug: string): SetupStep[] {
  const p = platform === Platform.IOS ? "ios" : "android";
  const paths = embeddedPath[framework] ?? embeddedPath[Framework.NATIVE]!;
  const out = p === "ios" ? paths.ios : paths.android;
  return [
    {
      title: "Link your project",
      note: "Once per machine or CI job. The API token needs the apps:read, data:read, data:write and deployments:write scopes.",
      command: `patchpilot login --api-url <API URL>\npatchpilot init --app ${slug}`,
    },
    {
      title: "Create a schema",
      note: "Once, for both platforms: the keys, their types and defaults (see the Data guide for schema.json).",
      command: "patchpilot data schema create --file schema.json",
    },
    {
      title: "Embed the defaults in your store build",
      note: p === "ios" ? paths.iosNote : "Run it before each store build so the build ships the current defaults and root.",
      command: `patchpilot data embed --schema <name@major> --platform ${p} --delivery-url <delivery URL> --channel production --out ${out}`,
    },
    {
      title: "Draft and sign a change",
      note: "Edit data.json between pull and push. Signing happens on your machine with your content key.",
      command: `patchpilot data pull --schema <name@major> --platform ${p} --out data.json\npatchpilot data push --file data.json\npatchpilot data sign <revision number> --key content.pem --file data.json`,
    },
    {
      title: "Roll it out",
      note: "Try it on staging first. Each step is signed with your deployment key; raise the percentage as you go. Production needs a second member's approval unless an owner turns it off.",
      command: `patchpilot deploy create --track data --revision <revision number> --schema <name@major> --channel staging --max-percent 100\npatchpilot deploy step <deployment id> --percent 10 --key deployment.pem`,
    },
  ];
}
