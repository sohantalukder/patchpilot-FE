import { DM_Sans, Space_Grotesk } from "next/font/google";

const heading = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

/** CSS variables read by the shared design tokens (--font-heading, --font-body). */
export const fontVariables = `${heading.variable} ${body.variable}`;
