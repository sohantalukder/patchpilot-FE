import type { Browser, Page } from "@playwright/test";

import { statePath } from "./env";

export type Actor = "owner" | "member" | "support" | "security" | "norole";

/** A page in its own context, signed in as the person global setup saved under that name. */
export async function as(browser: Browser, who: Actor): Promise<Page> {
  const context = await browser.newContext({ storageState: statePath(who) });
  return context.newPage();
}
