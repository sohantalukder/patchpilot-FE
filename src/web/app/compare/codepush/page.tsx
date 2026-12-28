import { buttonVariants } from "@patchpilot/ui/components/button";
import type { Metadata } from "next";

import { AtAGlance } from "../../docs/at-a-glance";
import { JsonLd } from "../../json-ld";
import { CapabilityMatrix } from "../../visuals/capability-matrix";
import { breadcrumbs } from "../breadcrumbs";
import { CompareSection } from "../compare-section";
import { CheckedNote } from "../compare-table";
import { codepushSources, codepushVersus } from "../competitors";
import { PageIntro } from "../page-intro";

const description =
  "App Center CodePush was retired on 31 March 2025. Compare PatchPilot with Bitrise CodePush, Revopush, Stallion and Hot Updater for bare React Native: signing, key rotation, rollouts and rollback.";

export const metadata: Metadata = {
  title: "CodePush alternative for bare React Native",
  description,
  alternates: { canonical: "/compare/codepush" },
  openGraph: { title: "PatchPilot vs CodePush", description, url: "/compare/codepush" },
};

const glance = [
  "App Center CodePush was retired on 31 March 2025. Bitrise CodePush, Revopush, Stallion and Hot Updater are available today.",
  "Each of them can sign updates with your own key, as PatchPilot does. PatchPilot also rotates keys over the air.",
  "PatchPilot adds approvals on protected channels and guardrails that pause a rollout when rollbacks climb.",
  "Some successors offer Expo support, diff updates or self-hosting, which PatchPilot does not.",
];

export default function CodePushComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Compare", path: "/compare" },
          { name: "PatchPilot vs CodePush", path: "/compare/codepush" },
        ])}
      />
      <PageIntro eyebrow="Compare" title="PatchPilot vs CodePush">
        <p>
          Microsoft retired App Center CodePush on 31 March 2025. Bitrise CodePush, Revopush, Stallion and self-hosted options such as
          Hot Updater and code-push-server forks now fill the gap. PatchPilot is a separate system for bare React Native, with signing on
          every plan, keys that rotate over the air, and approvals and automatic rollback in the same release flow.
        </p>
      </PageIntro>
      <AtAGlance items={glance} />

      <CompareSection
        id="features"
        eyebrow="Side by side"
        title="Feature by feature"
        lead="The right-hand column covers the CodePush successors. Where none of them documents something, the cell says so."
      >
        <CapabilityMatrix
          label="PatchPilot and CodePush successors compared"
          tools={[{ name: "PatchPilot" }, { name: "CodePush and its successors" }]}
          rows={codepushVersus.map((r) => ({ feature: r.feature, group: r.group, cells: [r.patchpilot, r.rival] }))}
        />
        <CheckedNote sources={codepushSources} />
      </CompareSection>

      <CompareSection id="choose-codepush" eyebrow="Fit" title="Choose a CodePush successor if" lead="One of these tools is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want to keep the CodePush SDK and workflow you already have, with as few changes as possible.</li>
            <li>You want a free tier: Bitrise CodePush has one.</li>
            <li>You want open source you run yourself: Hot Updater is MIT licensed and uses your own storage and database.</li>
            <li>You want diff updates to keep downloads small: Stallion ships them.</li>
            <li>Your app uses Expo: Bitrise CodePush and Hot Updater support it, and PatchPilot does not.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="choose-patchpilot" eyebrow="Fit" title="Choose PatchPilot if" lead="PatchPilot is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>You want to rotate content, deployment and root keys over the air, without shipping a new store build.</li>
            <li>You want approvals on protected channels, with a recent two-factor sign-in, before a rollout goes out.</li>
            <li>You want rollback to happen on the device when an update fails its health check, and rollouts to pause when rollbacks climb.</li>
            <li>You also want signed config and flags for Kotlin, Swift, Kotlin Multiplatform or Flutter apps, and store release status in the same place.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="migrate" eyebrow="Next" title="Moving from CodePush" lead="The migration guide walks through moving an app to PatchPilot.">
        <div className="flex flex-wrap gap-3">
          <a href="/docs/migrate" className={buttonVariants({ size: "lg" })}>
            Read the migration guide
          </a>
          <a href="/compare" className={buttonVariants({ variant: "outline", size: "lg" })}>
            All comparisons
          </a>
        </div>
      </CompareSection>
    </>
  );
}
