import { Ban, CircleCheck, Database, type LucideIcon } from "lucide-react";

/** What PatchPilot can send to an app, in display order. */
export const capabilities = [
  { key: "code", label: "Code updates" },
  { key: "config", label: "Config" },
  { key: "flags", label: "Flags" },
  { key: "resources", label: "Resources" },
  { key: "ui", label: "UI updates" },
  { key: "store", label: "Store releases" },
  { key: "monitoring", label: "Monitoring" },
] as const;

export type Capability = (typeof capabilities)[number]["key"];

export type PlatformStatus = { word: string; Icon: LucideIcon };

const building: PlatformStatus = { word: "Code updates and data", Icon: CircleCheck };
const dataSdk: PlatformStatus = { word: "Data SDK", Icon: Database };
const unsupported: PlatformStatus = { word: "Not supported", Icon: Ban };

const data: Capability[] = ["config", "flags", "resources", "store"];
/** Data plus signed UI screens (ADR-0035), drawn by the native SDKs' renderers. */
const dataAndUi: Capability[] = ["config", "flags", "resources", "ui", "store"];

/** One framework PatchPilot serves, with what it gets, where it stands and the docs page behind it. */
export type Platform = {
  id: string;
  name: string;
  scope: string;
  gets: Capability[];
  status: PlatformStatus;
  docs: { label: string; href: string };
};

/** Every framework on the site's platform grid, from the docs. Customers get the SDK packages from Support. */
export const platforms: Platform[] = [
  {
    id: "react-native",
    name: "Bare React Native",
    scope: "Signed Hermes bundles and assets, config, flags and resources through the React Native data SDK, and app monitoring. Android and iOS.",
    gets: ["code", ...data, "monitoring"],
    status: building,
    docs: { label: "React Native SDK docs", href: "/docs/react-native-sdk" },
  },
  {
    id: "flutter",
    name: "Flutter",
    scope: "Signed config, flags, resources and UI screens through the native SDKs, and app monitoring. No Dart code.",
    gets: [...dataAndUi, "monitoring"],
    status: dataSdk,
    docs: { label: "Flutter SDK docs", href: "/docs/sdk/flutter" },
  },
  {
    id: "kotlin",
    name: "Native Android and JVM (Kotlin)",
    scope: "Signed config, flags, resources and UI screens the app reads at run time, and app monitoring. No native code.",
    gets: [...dataAndUi, "monitoring"],
    status: dataSdk,
    docs: { label: "Kotlin SDK docs", href: "/docs/sdk/kotlin" },
  },
  {
    id: "swift",
    name: "Native iOS (Swift)",
    scope: "Signed config, flags, resources and UI screens the app reads at run time, and app monitoring. No native code.",
    gets: [...dataAndUi, "monitoring"],
    status: dataSdk,
    docs: { label: "Swift SDK docs", href: "/docs/sdk/swift" },
  },
  {
    id: "kmp",
    name: "Kotlin Multiplatform",
    scope: "The Kotlin data SDK from shared code, with UI screens drawn by Compose Multiplatform, on Android and iOS. No native code.",
    gets: dataAndUi,
    status: dataSdk,
    docs: { label: "Kotlin Multiplatform SDK docs", href: "/docs/sdk/kmp" },
  },
  {
    id: "expo",
    name: "Expo",
    scope: "PatchPilot has no Expo dependency or protocol, so Expo apps are not supported.",
    gets: [],
    status: unsupported,
    docs: { label: "PatchPilot vs Expo EAS Update", href: "/compare/expo-updates" },
  },
];

/** The platform with this id. Throws for an unknown id, so a typo fails the build's tests. */
export function platform(id: string) {
  const p = platforms.find((x) => x.id === id);
  if (!p) throw new Error(`unknown platform ${id}`);
  return p;
}
