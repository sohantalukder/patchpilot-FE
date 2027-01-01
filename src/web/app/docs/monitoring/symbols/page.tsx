import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/symbols",
  "Make monitored stack traces readable: Hermes source maps, R8 mappings, native symbols, Flutter split debug info and obfuscation maps, and iOS dSYMs. Plus commits, packages and build sizes from CI.",
);

const storeMaps = `patchpilot symbols upload --platform <android|ios> --bundle <shipped bundle> --map <composed map> [--app-version 1.4.0]
patchpilot symbols check --platform <android|ios> --bundle <shipped bundle>   # exit 0 ready, 3 missing or not ready`;

const gradle = `def patchpilotUploadSourceMap = tasks.register("patchpilotUploadSourceMap", Exec) {
    def generated = layout.buildDirectory.dir("generated").get().asFile
    workingDir rootDir.parentFile
    commandLine "patchpilot", "symbols", "upload", "--platform", "android",
        "--bundle", "$generated/assets/react/release/index.android.bundle",
        "--map", "$generated/sourcemaps/react/release/index.android.bundle.map",
        "--app-version", android.defaultConfig.versionName
}
afterEvaluate {
    tasks.named("createBundleReleaseJsAndAssets") { finalizedBy(patchpilotUploadSourceMap) }
}`;

const xcodeExport = `export SOURCEMAP_FILE="$DERIVED_FILE_DIR/main.jsbundle.map"`;

const xcodeUpload = `if [ "$CONFIGURATION" = "Release" ]; then
  patchpilot symbols upload --platform ios \\
    --bundle "$CONFIGURATION_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/main.jsbundle" \\
    --map "$DERIVED_FILE_DIR/main.jsbundle.map" \\
    --app-version "$MARKETING_VERSION" --dir "$PROJECT_DIR/.."
fi`;

const r8 = `patchpilot symbols upload --r8 android/app/build/outputs/mapping/release/mapping.txt --app-build 412 [--app-version 1.4.0]`;

const native = `patchpilot symbols upload --native app/build/intermediates/merged_native_libs/release/out/lib/arm64-v8a/libmyapp.so
patchpilot symbols upload --native build/debug-info/app.android-arm64.symbols --native build/debug-info/app.android-arm.symbols`;

const dart = `patchpilot symbols upload --native build/debug-info/app.android-arm64.symbols --native build/debug-info/app.android-arm.symbols \\
  --dart-obfuscation-map build/obfuscation.json`;

const dsym = `patchpilot symbols upload --dsym build/App.xcarchive/dSYMs/App.app.dSYM --dsym build/App.xcarchive/dSYMs/Shop.framework.dSYM`;

const ci = `# suspect commits and the release page's commit list
patchpilot monitor commits --platform android --app-version 4.2.0 --app-build 412
# the packages each build was made with
patchpilot monitor packages --platform ios --app-version 4.2.0 --app-build 412 --lockfile package-lock.json --lockfile ios/Podfile.lock
# download and install size, for the Sizes page
patchpilot monitor size --platform android --app-version 4.2.0 --app-build 412 --file app/build/outputs/bundle/release/app-release.aab`;

export default function MonitoringSymbolsPage() {
  return (
    <DocPage href="/docs/monitoring/symbols">
      <DocSection id="overview" title="Why it's needed">
        <p>
          Release builds are compiled, minified or obfuscated, so a device reports positions like <code>index.android.bundle:1:48213</code> or
          an address in a library. PatchPilot turns them back into your file, function and line with files your build produces. Upload them
          from CI with an API token that has the <code>symbols:write</code> scope. Nothing here uploads your binaries or source.
        </p>
        <p>
          The first file uploaded for a build wins. Uploading the same file again succeeds; a different one for the same build fails, because
          the build that shipped has only one true map. A file uploaded later doesn&apos;t rewrite events already stored.
        </p>
      </DocSection>

      <DocSection id="javascript" title="React Native: Hermes source maps">
        <p>
          PatchPilot keeps one map per bundle, keyed by the bundle&apos;s SHA-256, which the device reports with every error. For{" "}
          <Link href="/docs/react-native-sdk">PatchPilot updates</Link> there is nothing to do: <code>patchpilot bundle</code> writes the map and{" "}
          <code>patchpilot update create</code> uploads it. For store builds, upload after each release build:
        </p>
        <CodeBlock code={storeMaps} />
        <p>On Android, add this to the end of <code>android/app/build.gradle</code> to upload after every release bundle:</p>
        <CodeBlock code={gradle} label="Gradle" />
        <p>
          On iOS, Xcode writes a map only when <code>SOURCEMAP_FILE</code> is set. Add this export at the start of the &quot;Bundle React Native
          code and images&quot; phase, then a Run Script phase after it:
        </p>
        <CodeBlock code={xcodeExport} />
        <CodeBlock code={xcodeUpload} />
        <p>
          An error whose bundle has no map yet waits up to 10 minutes if the bundle is new, in case the upload is on its way, and is then
          shown as missing its map.
        </p>
      </DocSection>

      <DocSection id="r8" title="Android: R8 mappings">
        <p>Upload R8&apos;s mapping for each release build, named by its <code>versionCode</code>:</p>
        <CodeBlock code={r8} />
        <p>Two builds that share a <code>versionCode</code>, such as two flavors, can&apos;t both have a mapping; the first upload wins.</p>
      </DocSection>

      <DocSection id="native" title="Android: native code and Flutter">
        <p>
          Native frames in crashes and ANRs carry each library&apos;s GNU build ID. Upload the unstripped library, or Flutter&apos;s{" "}
          <code>--split-debug-info</code> output. The CLI reads the file on your machine and uploads only a line table of function names,
          files and lines.
        </p>
        <CodeBlock code={native} />
        <p>
          For a Flutter app built with <code>--obfuscate</code>, also build with <code>--save-obfuscation-map=build/obfuscation.json</code> and
          upload the map with the symbols files, so errors are grouped under their original type names:
        </p>
        <CodeBlock code={dart} />
        <p>Obfuscated Dart stack traces can be read on Android only.</p>
      </DocSection>

      <DocSection id="ios" title="iOS: dSYMs">
        <p>
          iOS crashes and hangs arrive with each frame&apos;s binary UUID and offset. Upload each store build&apos;s dSYMs; the CLI uploads only
          a line table per architecture. Set Debug Information Format to &quot;DWARF with dSYM File&quot; for the builds you ship.
        </p>
        <CodeBlock code={dsym} />
      </DocSection>

      <DocSection id="ci-extras" title="Commits, packages and sizes">
        <CodeBlock code={ci} />
        <ul>
          <li>
            <code>commits</code> reads <code>git log</code> from the previous tag (or <code>--since</code>) to <code>HEAD</code>, at most 500
            commits, and sends each SHA, author name, time, subject and changed paths. Author emails are never sent. Add code mappings under Code
            links in the console so frames match your repository&apos;s paths.
          </li>
          <li>
            <code>packages</code> reads <code>pubspec.lock</code>, <code>package-lock.json</code>, <code>yarn.lock</code> and{" "}
            <code>Podfile.lock</code>, and sends names and versions only, up to 2,000.
          </li>
          <li>
            <code>size</code> reads the <code>.apk</code>, <code>.aab</code> or <code>.ipa</code> on your machine and sends a summary: download
            and install size, size by category and the 50 largest files. Sizes are estimates; the stores&apos; numbers can differ.
          </li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
