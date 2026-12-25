import type { CSSProperties } from "react";

/** Animation delay for the `fade-up` and `pop` classes in globals.css. */
export const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
