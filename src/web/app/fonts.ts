import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";

const text = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const heading = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

/** CSS variables read by the shared design tokens (--font-sans, --font-heading, --font-mono). */
export const fontVariables = `${text.variable} ${heading.variable} ${code.variable}`;
