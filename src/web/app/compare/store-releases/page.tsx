import { buttonVariants } from "@patchpilot/ui/components/button";
import type { Metadata } from "next";

import { AtAGlance } from "../../docs/at-a-glance";
import { JsonLd } from "../../json-ld";
import { CapabilityMatrix, matrixFrom } from "../../visuals/capability-matrix";
import { breadcrumbs } from "../breadcrumbs";
import { CompareSection } from "../compare-section";
import { CheckedNote } from "../compare-table";
import { patchpilotStore, storeColumns, storeCompetitors } from "../competitors";
import { PageIntro } from "../page-intro";

const title = "Store release management compared";
const description =
  "PatchPilot, Fastlane, Bitrise Release Management, Codemagic and the Play Console and App Store Connect: staged rollouts, phased releases, production approvals, release status, in-app update prompts, CI and MCP.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/compare/store-releases" },
  openGraph: { title, description, url: "/compare/store-releases" },
};

const glance = [
  "Every tool here can run a Google Play staged rollout and an App Store phased release.",
  "PatchPilot and Bitrise Release Management add an approval before production. PatchPilot asks a second member for every production step by default.",
  "PatchPilot's SDKs include in-app update prompts: Play In-App Updates on Android and the App Store page on iOS.",
  "PatchPilot does not handle store listings, screenshots or metadata. Use the store consoles or your publishing tool for those.",
];

const { tools, rows } = matrixFrom(
  { name: "PatchPilot", sources: [{ label: "Store releases", href: "/docs/store-releases" }, { label: "AI agents and MCP", href: "/docs/ai" }] },
  storeColumns,
  patchpilotStore,
  storeCompetitors,
);

export default function StoreReleasesComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Compare", path: "/compare" },
          { name: "Store releases", path: "/compare/store-releases" },
        ])}
      />
      <PageIntro eyebrow="Compare" title={title}>
        <p>
          The patchpilot store commands upload a build and move it through Google Play or App Store Connect with your own store key, which
          goes straight from your machine or CI to Google or Apple. Production steps wait for another member&apos;s approval, and the
          console&apos;s Store page shows what changed. It works for React Native, Flutter, native and Kotlin Multiplatform apps.
        </p>
      </PageIntro>
      <AtAGlance items={glance} />

      <CompareSection id="features" eyebrow="Side by side" title="Feature by feature" lead="Where a vendor's documentation says nothing, the cell says Not documented.">
        <CapabilityMatrix label="Store release tools compared" tools={tools} rows={rows} />
        <CheckedNote />
      </CompareSection>

      <CompareSection id="choose-others" eyebrow="Fit" title="Choose another tool if" lead="Fastlane, Bitrise, Codemagic or the store consoles are the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want one tool to build and publish the binary: Codemagic and Bitrise run the build, and Fastlane scripts it in any CI.</li>
            <li>You manage store listings, screenshots and metadata as part of each release.</li>
            <li>You already use Bitrise and want approval tasks and stage tracking next to your workflows.</li>
            <li>You release rarely and the stores&apos; own consoles are enough.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="choose-patchpilot" eyebrow="Fit" title="Choose PatchPilot if" lead="PatchPilot is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want a second member to approve every production step, recorded with a digest of exactly what will change.</li>
            <li>You want store releases on the same page as your over-the-air updates and config rollouts.</li>
            <li>You want in-app update prompts from the same SDK that reads your config.</li>
            <li>You want AI agents to read release status without being able to change it.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="next" eyebrow="Next" title="Read more" lead="How store releases and approvals work in PatchPilot.">
        <div className="flex flex-wrap gap-3">
          <a href="/docs/store-releases" className={buttonVariants({ size: "lg" })}>
            Read the store release guide
          </a>
          <a href="/docs/store-policy" className={buttonVariants({ variant: "outline", size: "lg" })}>
            App Store and Google Play rules
          </a>
          <a href="/compare" className={buttonVariants({ variant: "outline", size: "lg" })}>
            All comparisons
          </a>
        </div>
      </CompareSection>
    </>
  );
}
