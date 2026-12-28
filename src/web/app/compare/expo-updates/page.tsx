import { buttonVariants } from "@patchpilot/ui/components/button";
import type { Metadata } from "next";

import { AtAGlance } from "../../docs/at-a-glance";
import { JsonLd } from "../../json-ld";
import { CapabilityMatrix } from "../../visuals/capability-matrix";
import { breadcrumbs } from "../breadcrumbs";
import { CompareSection } from "../compare-section";
import { CheckedNote } from "../compare-table";
import { expoSources, expoVersus } from "../competitors";
import { PageIntro } from "../page-intro";

const description =
  "PatchPilot and Expo EAS Update compared: Expo dependency, code signing by plan, key rotation without a new binary, staged rollouts, approvals and automatic rollback.";

export const metadata: Metadata = {
  title: "PatchPilot vs Expo EAS Update",
  description,
  alternates: { canonical: "/compare/expo-updates" },
  openGraph: { title: "PatchPilot vs Expo EAS Update", description, url: "/compare/expo-updates" },
};

const glance = [
  "EAS Update suits Expo apps and React Native apps that use expo-updates. PatchPilot is for bare React Native apps without Expo.",
  "PatchPilot signs with your own key on every plan. Expo limits it to the Production and Enterprise plans.",
  "PatchPilot rotates keys over the air. With Expo, a new certificate needs a new binary.",
  "PatchPilot adds approvals on protected channels, and guardrails that pause a rollout when devices roll back.",
];

export default function ExpoUpdatesComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Compare", path: "/compare" },
          { name: "PatchPilot vs Expo EAS Update", path: "/compare/expo-updates" },
        ])}
      />
      <PageIntro eyebrow="Compare" title="PatchPilot vs Expo EAS Update">
        <p>
          EAS Update is Expo&apos;s over-the-air service. It suits Expo apps and React Native apps that already use expo-updates and Expo
          modules. PatchPilot is for bare React Native apps without Expo, and puts signing on every plan, key rotation over the air, approvals
          and automatic rollback into one release flow. EAS Update is mature and has a large ecosystem.
        </p>
      </PageIntro>
      <AtAGlance items={glance} />

      <CompareSection id="features" eyebrow="Side by side" title="Feature by feature" lead="Where Expo's documentation says nothing, the cell says Not documented.">
        <CapabilityMatrix
          label="PatchPilot and Expo EAS Update compared"
          tools={[{ name: "PatchPilot" }, { name: "Expo EAS Update" }]}
          rows={expoVersus.map((r) => ({ feature: r.feature, group: r.group, cells: [r.patchpilot, r.rival] }))}
        />
        <CheckedNote sources={expoSources} />
      </CompareSection>

      <CompareSection id="choose-expo" eyebrow="Fit" title="Choose Expo EAS Update if" lead="Expo is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>Your app is built with Expo or uses Continuous Native Generation.</li>
            <li>You already depend on Expo modules and want updates from the same platform.</li>
            <li>You want a mature update service with a large ecosystem around it.</li>
            <li>Signing with your own key on the Production or Enterprise plan works for you, and a new binary to change certificates is acceptable.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="choose-patchpilot" eyebrow="Fit" title="Choose PatchPilot if" lead="PatchPilot is the better fit in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>Your app is bare React Native and you do not want expo-updates or Expo modules in it.</li>
            <li>You want to sign updates with your own key whatever plan you are on.</li>
            <li>You want to rotate signing keys without shipping a new store build.</li>
            <li>You want approvals on protected channels and automatic rollback on the device when an update fails its health check.</li>
          </ul>
        </div>
      </CompareSection>

      <CompareSection id="migrate" eyebrow="Next" title="Moving from EAS Update" lead="The migration guide walks through moving an app to PatchPilot.">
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
