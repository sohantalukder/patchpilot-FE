import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fontVariables } from "./fonts";
import "./globals.css";
import { siteDescription, siteName, siteUrl } from "./site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "PatchPilot · Signed over-the-air updates for bare React Native", template: "%s · PatchPilot" },
  description: siteDescription,
  applicationName: siteName,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName, title: "PatchPilot · Signed over-the-air updates for bare React Native", description: siteDescription, url: "/" },
  twitter: { card: "summary_large_image", title: "PatchPilot · Signed over-the-air updates for bare React Native", description: siteDescription },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
