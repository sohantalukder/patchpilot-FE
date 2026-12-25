import type { Metadata } from "next";
import type { ReactNode } from "react";
import { QueryProvider } from "@patchpilot/ui/query-provider";

import { AdminShell } from "./admin-shell";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatchPilot · Staff console",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <QueryProvider>
          <AdminShell>{children}</AdminShell>
        </QueryProvider>
      </body>
    </html>
  );
}
