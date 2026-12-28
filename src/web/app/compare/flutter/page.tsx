import { buttonVariants } from "@patchpilot/ui/components/button";
import type { Metadata } from "next";

import { AtAGlance } from "../../docs/at-a-glance";
import { JsonLd } from "../../json-ld";
import { CapabilityMatrix, matrixFrom } from "../../visuals/capability-matrix";
import { breadcrumbs } from "../breadcrumbs";
import { CompareSection } from "../compare-section";
import { CheckedNote } from "../compare-table";
import { flutterColumns, flutterCompetitors, patchpilotFlutter } from "../competitors";
import { PageIntro } from "../page-intro";

const title = "PatchPilot vs Shorebird and Firebase Remote Config for Flutter";
const description =
  "PatchPilot, Shorebird, Firebase Remote Config and ConfigCat for Flutter apps: Dart code push, signed config and flags, rollouts, rollback, experiments and MCP access.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/compare/flutter" },
  openGraph: { title, description, url: "/compare/flutter" },
};

const glance = [
  "Shorebird pushes Dart code and Flutter assets. PatchPilot sends Flutter apps signed config, flags and resource files, never code.",
  "PatchPilot and Shorebird both check a signature on the device. Firebase Remote Config and ConfigCat do not document signed payloads.",
  "Firebase Remote Config pairs with Firebase A/B Testing, and ConfigCat has an on-premise plan. PatchPilot runs no experiments and has no self-hosting.",
  "PatchPilot also runs Google Play and App Store releases for Flutter builds from the same account.",
];

const { tools, rows } = matrixFrom(
  { name: "PatchPilot", sources: [{ label: "Flutter SDK", href: "/docs/sdk/flutter" }, { label: "Remote config and flags", href: "/docs/data" }] },
  flutterColumns,
  patchpilotFlutter,
  flutterCompetitors,
);

export default function FlutterComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Compare", path: "/compare" },
          { name: "Flutter", path: "/compare/flutter" },
        ])}
      />
      <PageIntro eyebrow="Compare" title={title}>
        <p>
          Flutter teams usually weigh two kinds of tool. Shorebird patches Dart code in a released app. Firebase Remote Config and flag
          services such as ConfigCat change values the app already knows how to read. PatchPilot is the second kind: signed config, flags and
          resource files, checked by the native SDKs under the Flutter plugin before the app uses them.
        </p>
      </PageIntro>
      <AtAGlance items={glance} />

      <CompareSection id="features" eyebrow="Side by side" title="Feature by feature" lead="Where a vendor's documentation says nothing, the cell says Not documented.">
        <CapabilityMatrix label="Flutter tools compared" tools={tools} rows={rows} />
        <CheckedNote />
      </CompareSection>

      <CompareSection id="choose-others" eyebrow="Fit" title="Choose Shorebird or Firebase if" lead="They are the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You need to fix Dart code in a released app without a store release: that is Shorebird&apos;s job.</li>
            <li>You want Flutter assets from pubspec.yaml patched along with the code.</li>
            <li>You want A/B tests measured for you: Firebase Remote Config works with Firebase A/B Testing.</li>
            <li>You target by Analytics audiences, language or imported segments.</li>
            <li>You must run the service yourself: ConfigCat has an on-premise plan.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="choose-patchpilot" eyebrow="Fit" title="Choose PatchPilot if" lead="PatchPilot is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want config, flags and resource files that the device refuses unless they carry your signature.</li>
            <li>You want protected channels where another member approves a data rollout before it goes out.</li>
            <li>You also ship React Native, Kotlin, Swift or Kotlin Multiplatform apps and want one account for all of them.</li>
            <li>You want Google Play and App Store releases, with a second approver for production, in the same place.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="next" eyebrow="Next" title="Read more" lead="The Flutter SDK guide and the docs behind this page.">
        <div className="flex flex-wrap gap-3">
          <a href="/docs/sdk/flutter" className={buttonVariants({ size: "lg" })}>
            Read the Flutter SDK guide
          </a>
          <a href="/docs/data" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Remote config and flags
          </a>
          <a href="/compare" className={buttonVariants({ variant: "outline", size: "lg" })}>
            All comparisons
          </a>
        </div>
      </CompareSection>
    </>
  );
}
