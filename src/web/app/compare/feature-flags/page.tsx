import { buttonVariants } from "@patchpilot/ui/components/button";
import type { Metadata } from "next";

import { AtAGlance } from "../../docs/at-a-glance";
import { JsonLd } from "../../json-ld";
import { CapabilityMatrix, matrixFrom } from "../../visuals/capability-matrix";
import { breadcrumbs } from "../breadcrumbs";
import { CompareSection } from "../compare-section";
import { CheckedNote } from "../compare-table";
import { flagColumns, flagCompetitors, patchpilotFlags } from "../competitors";
import { PageIntro } from "../page-intro";

const title = "Signed remote config and feature flags compared";
const description =
  "PatchPilot, Firebase Remote Config, LaunchDarkly, ConfigCat and Statsig for mobile apps: Kotlin, Swift, Kotlin Multiplatform, Flutter and React Native SDKs, signed payloads, offline defaults, targeting, rollouts, experiments and MCP.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/compare/feature-flags" },
  openGraph: { title, description, url: "/compare/feature-flags" },
};

const glance = [
  "PatchPilot signs every config revision and rollout step with your keys, and the SDK checks both on the device. The others do not document signed payloads.",
  "LaunchDarkly, Statsig, ConfigCat and Firebase target far more finely, and most run experiments. PatchPilot has simple rules and percentage splits.",
  "ConfigCat and PatchPilot both have a Kotlin Multiplatform SDK. The others do not document one.",
  "Firebase Remote Config says end users can read any parameter. PatchPilot data is signed, not secret, so neither is a place for secrets.",
];

const { tools, rows } = matrixFrom(
  { name: "PatchPilot", sources: [{ label: "Remote config and flags", href: "/docs/data" }, { label: "AI agents and MCP", href: "/docs/ai" }] },
  flagColumns,
  patchpilotFlags,
  flagCompetitors,
);

export default function FeatureFlagsComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Compare", path: "/compare" },
          { name: "Feature flags", path: "/compare/feature-flags" },
        ])}
      />
      <PageIntro eyebrow="Compare" title={title}>
        <p>
          Flag services decide which value a device sees. PatchPilot also proves where the value came from: each revision of config, flags
          and resource files is signed with your content key, each rollout step with your deployment key, and the Kotlin, Swift, Kotlin
          Multiplatform, Flutter and React Native SDKs check both before the app reads anything. In return, its targeting is much simpler
          than the dedicated flag tools.
        </p>
      </PageIntro>
      <AtAGlance items={glance} />

      <CompareSection id="features" eyebrow="Side by side" title="Feature by feature" lead="Where a vendor's documentation says nothing, the cell says Not documented.">
        <CapabilityMatrix label="Remote config and feature flag tools compared" tools={tools} rows={rows} />
        <CheckedNote />
      </CompareSection>

      <CompareSection id="choose-others" eyebrow="Fit" title="Choose a dedicated flag tool if" lead="Firebase, LaunchDarkly, ConfigCat or Statsig is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You run experiments and want the results measured: Statsig and LaunchDarkly have experimentation, and Firebase has A/B Testing.</li>
            <li>You target by audiences, segments or many user attributes, with rules far richer than PatchPilot&apos;s.</li>
            <li>You must host the service yourself: ConfigCat has an on-premise plan.</li>
            <li>You also need flags in web apps, which those tools cover and PatchPilot does not.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="choose-patchpilot" eyebrow="Fit" title="Choose PatchPilot if" lead="PatchPilot is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want the device to refuse any config, flag or file that does not carry your signature, so the server cannot change it.</li>
            <li>You want flags rolled out like an update: signed percentage steps per channel, with an approver on protected channels.</li>
            <li>You want resource files (JSON, text and images) delivered with the same signing and rollout as your config.</li>
            <li>You also ship React Native updates or store releases and want them in one account.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="next" eyebrow="Next" title="Read more" lead="How remote config and flags work in PatchPilot.">
        <div className="flex flex-wrap gap-3">
          <a href="/docs/data" className={buttonVariants({ size: "lg" })}>
            Read the remote config guide
          </a>
          <a href="/docs/signing" className={buttonVariants({ variant: "outline", size: "lg" })}>
            How signing works
          </a>
          <a href="/compare" className={buttonVariants({ variant: "outline", size: "lg" })}>
            All comparisons
          </a>
        </div>
      </CompareSection>
    </>
  );
}
