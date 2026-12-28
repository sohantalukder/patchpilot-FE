import { Atom, Ban, Bot, CircleCheck, Database, Feather, Layers, type LucideIcon, Smartphone, TabletSmartphone } from "lucide-react";

/** What PatchPilot can send to an app, in display order. */
export const capabilities = [
  { key: "code", label: "Code updates" },
  { key: "config", label: "Config" },
  { key: "flags", label: "Flags" },
  { key: "resources", label: "Resources" },
  { key: "store", label: "Store releases" },
] as const;

export type Capability = (typeof capabilities)[number]["key"];

export type PlatformStatus = { word: string; Icon: LucideIcon };

const building: PlatformStatus = { word: "Code updates and data", Icon: CircleCheck };
const dataSdk: PlatformStatus = { word: "Data SDK", Icon: Database };
const unsupported: PlatformStatus = { word: "Not supported", Icon: Ban };

const data: Capability[] = ["config", "flags", "resources", "store"];

/** One framework PatchPilot serves, with what it gets, where it stands and the docs page behind it. */
export type Platform = {
  id: string;
  name: string;
  Mark: LucideIcon;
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
    Mark: Atom,
    scope: "Signed Hermes bundles and assets, plus config, flags and resources through the React Native data SDK. Android and iOS.",
    gets: ["code", ...data],
    status: building,
    docs: { label: "React Native SDK docs", href: "/docs/react-native-sdk" },
  },
  {
    id: "flutter",
    name: "Flutter",
    Mark: Feather,
    scope: "Signed config, flags and resources through the native SDKs. No Dart code.",
    gets: data,
    status: dataSdk,
    docs: { label: "Flutter SDK docs", href: "/docs/sdk/flutter" },
  },
  {
    id: "kotlin",
    name: "Native Android and JVM (Kotlin)",
    Mark: Bot,
    scope: "Signed config, flags and resources the app reads at run time. No native code.",
    gets: data,
    status: dataSdk,
    docs: { label: "Kotlin SDK docs", href: "/docs/sdk/kotlin" },
  },
  {
    id: "swift",
    name: "Native iOS (Swift)",
    Mark: Smartphone,
    scope: "Signed config, flags and resources the app reads at run time. No native code.",
    gets: data,
    status: dataSdk,
    docs: { label: "Swift SDK docs", href: "/docs/sdk/swift" },
  },
  {
    id: "kmp",
    name: "Kotlin Multiplatform",
    Mark: Layers,
    scope: "The Kotlin data SDK from shared code, on Android and iOS. No native code.",
    gets: data,
    status: dataSdk,
    docs: { label: "Kotlin Multiplatform SDK docs", href: "/docs/sdk/kmp" },
  },
  {
    id: "expo",
    name: "Expo",
    Mark: TabletSmartphone,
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
