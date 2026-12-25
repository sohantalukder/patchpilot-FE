import { Geist, Geist_Mono } from "next/font/google";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

/** CSS variables read by the shared design tokens (--font-sans, --font-mono). */
export const fontVariables = `${sans.variable} ${mono.variable}`;
