import { Platform } from "@patchpilot/api/customer";

export type CliStep = { title: string; note?: string; command: string };

const playKey = "--key service-account.json";
const ascKey = "--key AuthKey.p8 --key-id <key-id> --issuer-id <issuer-id>";

/** The CLI's store commands for one platform, from first upload to a full rollout (patchpilot-BE `cmd_store.go`). */
export function storeCliSteps(platform: Platform): CliStep[] {
  if (platform === Platform.IOS) {
    return [
      {
        title: "Upload a build to TestFlight",
        note: "The .ipa goes straight to Apple. Version and build are required.",
        command: `patchpilot store upload --platform ios --file app.ipa --version 1.2.0 --build 45 --testflight-group "Beta testers" ${ascKey}`,
      },
      { title: "Submit it for App Store review", note: "--phased starts Apple's 7-day phased release once it is approved.", command: `patchpilot store submit --platform ios --version 1.2.0 --build 45 --phased ${ascKey}` },
      { title: "Pause, resume or complete the phased release", command: `patchpilot store rollout --platform ios --version 1.2.0 --pause ${ascKey}` },
    ];
  }
  return [
    {
      title: "Upload a build to a testing track",
      note: "The .aab goes straight to Google. Create the app and upload its first build in Play Console by hand first.",
      command: `patchpilot store upload --platform android --file app.aab --track internal --version 1.2.0 ${playKey}`,
    },
    { title: "Promote it to production with a staged rollout", note: "--priority sets Play's in-app update priority, 0 to 5.", command: `patchpilot store promote --platform android --to production --version-code 45 --rollout 10 --priority 3 ${playKey}` },
    { title: "Widen, pause, resume or complete the rollout", command: `patchpilot store rollout --platform android --percent 50 ${playKey}` },
  ];
}
