import type { Metadata } from "next";
import type { ReactNode } from "react";
import { QueryProvider } from "@patchpilot/ui/query-provider";

import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatchPilot · Customer console",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
