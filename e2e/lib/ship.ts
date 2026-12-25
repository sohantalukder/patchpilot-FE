import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { backendDir, stateDir, urls } from "./env";

/** A minimal bare React Native project, enough for the CLI's runtime fingerprint (same shape as the BE fingerprint fixture). */
const project: Record<string, string> = {
  "package.json": `{"name":"gate","version":"1.0.0","dependencies":{"react":"19.2.0","react-native":"0.89.1"}}`,
  "node_modules/react-native/package.json": `{"name":"react-native","version":"0.89.1"}`,
  "node_modules/react-native/node_modules/hermes-compiler/package.json": `{"name":"hermes-compiler","version":"260318099.0.9"}`,
  "index.js": "console.log('gate')",
  "android/build.gradle": "buildscript {}",
  "android/settings.gradle": "include ':app'",
  "android/gradle.properties": "newArchEnabled=true\nhermesEnabled=true\nreactNativeArchitectures=arm64-v8a\n",
  "android/app/build.gradle": "android { namespace 'com.example.gate' }",
  "android/app/src/main/AndroidManifest.xml": "<manifest/>",
};

/** A file with the Hermes bytecode header the API checks (magic and version 96), then any body. */
function hermesFile(body: string): Buffer {
  const head = Buffer.alloc(12);
  head.writeBigUInt64LE(0x1f1903c103bc1fc6n);
  head.writeUInt32LE(96, 8);
  return Buffer.concat([head, Buffer.from(body)]);
}

/**
 * Ships one update to staging at 10% with the real CLI, so the gate has an active deployment to hold: keys, root,
 * runtime, a signed update, a deployment and a signed step. Returns the deployment ID.
 */
export function shipToStaging(slug: string, token: string): string {
  const cli = path.join(stateDir, "patchpilot");
  execFileSync("go", ["build", "-o", cli, "./cmd/patchpilot"], { cwd: backendDir, stdio: "inherit" });
  const dir = mkdtempSync(path.join(stateDir, "project-"));
  for (const [rel, body] of Object.entries(project)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), body);
  }
  writeFileSync(path.join(dir, "index.android.bundle"), hermesFile(`gate ${Date.now()}`));
  mkdirSync(path.join(dir, ".keys"), { mode: 0o700 });
  const env = { ...process.env, PATCHPILOT_API_URL: urls.customerApi, PATCHPILOT_TOKEN: token };
  const run = (...args: string[]) => execFileSync(cli, args, { cwd: dir, env, encoding: "utf8" });

  run("init", "--app", slug);
  for (const k of ["root", "content", "deployment"]) run("keys", "generate", "--out", `.keys/${k}.pem`);
  run("root", "create", "--version", "1", "--root-key", ".keys/root.pem.pub", "--content-key", ".keys/content.pem.pub", "--deployment-key", ".keys/deployment.pem.pub", "--out", ".keys/root-v1.json");
  run("sign", "--type", "root", "--key", ".keys/root.pem", "--in", ".keys/root-v1.json", "--out", ".keys/root-v1.signed.json");
  run("root", "push", ".keys/root-v1.signed.json");
  run("embed", "--platform", "android", "--delivery-url", urls.delivery, "--channel", "staging");
  const update = /Drafted update (\S+):/.exec(run("update", "create", "--platform", "android", "--bundle", "index.android.bundle", "--key", ".keys/content.pem"))?.[1];
  if (!update) throw new Error("update create printed no update ID");
  const deployment = /Deployment (\S+):/.exec(run("deploy", "create", "--update", update, "--channel", "staging", "--max-percent", "100"))?.[1];
  if (!deployment) throw new Error("deploy create printed no deployment ID");
  run("deploy", "step", deployment, "--percent", "10", "--key", ".keys/deployment.pem");
  return deployment;
}

/** Runs the CLI in the project shipToStaging made for this app (its keys are under .keys/), with the given token. */
export function cliForApp(appId: string, token: string): (...args: string[]) => string {
  const dir = readdirSync(stateDir)
    .filter((d) => d.startsWith("project-"))
    .map((d) => path.join(stateDir, d))
    .find((d) => {
      try {
        return JSON.parse(readFileSync(path.join(d, "patchpilot.json"), "utf8")).appId === appId;
      } catch {
        return false;
      }
    });
  if (!dir) throw new Error(`no CLI project for app ${appId}`);
  const env = { ...process.env, PATCHPILOT_API_URL: urls.customerApi, PATCHPILOT_TOKEN: token };
  return (...args: string[]) => execFileSync(path.join(stateDir, "patchpilot"), args, { cwd: dir, env, encoding: "utf8" });
}
