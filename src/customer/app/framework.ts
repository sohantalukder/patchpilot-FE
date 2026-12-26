import { Framework, type App } from "@patchpilot/api/customer";
import { helpLinks } from "@patchpilot/ui/help-links";

/** The frameworks an app can be registered with, in the order the console offers them. */
export const frameworks = [
  { value: Framework.REACT_NATIVE, label: "React Native", hint: "Signed code updates, store releases and Data.", guides: [{ label: "React Native data SDK guide", slug: "react-native-data" }] },
  { value: Framework.FLUTTER, label: "Flutter", hint: "Data: signed config, flags and resources.", guides: [{ label: "Flutter SDK guide", slug: "flutter" }] },
  {
    value: Framework.NATIVE,
    label: "Native (Kotlin / Swift)",
    hint: "Data: signed config, flags and resources.",
    guides: [
      { label: "Kotlin SDK guide", slug: "kotlin" },
      { label: "Swift SDK guide", slug: "swift" },
    ],
  },
  { value: Framework.KOTLIN_MULTIPLATFORM, label: "Kotlin Multiplatform", hint: "Data: signed config, flags and resources.", guides: [{ label: "KMP SDK guide", slug: "kmp" }] },
];

/**
 * Whether the app gets code updates, releases and runtimes: React Native only (ADR-0030). An API that predates the
 * field sends no framework, and every app was React Native then.
 */
export function hasCodeUpdates(app: Pick<App, "framework">): boolean {
  return !app.framework || app.framework === Framework.REACT_NATIVE;
}

export function frameworkLabel(f: Framework): string {
  return frameworks.find((x) => x.value === f)?.label ?? "React Native";
}

const docs = helpLinks.find((l) => l.label === "Docs")!.href.replace(/\/$/, "");

/** The public site's SDK guides for a framework. */
export function sdkGuides(f: Framework): { label: string; href: string }[] {
  return (frameworks.find((x) => x.value === f)?.guides ?? []).map((g) => ({ label: g.label, href: `${docs}/sdk/${g.slug}` }));
}
