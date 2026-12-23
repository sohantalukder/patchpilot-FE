import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatchPilot",
  description: "Signed over-the-air updates for bare React Native apps. In development.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
