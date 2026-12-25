import { readFileSync } from "node:fs";
import path from "node:path";

import { stateDir } from "./env";

/** What global setup created for this run. */
export type Fixtures = {
  stamp: string;
  /** The owner's organization where the second customer is a developer, with an app and an active staging deployment. */
  gate: { id: string; name: string };
  /** An organization of the owner's that the second customer doesn't belong to. */
  other: { id: string; name: string };
  app: { id: string; name: string };
  deploymentId: string;
};

export const fixtures = (): Fixtures => JSON.parse(readFileSync(path.join(stateDir, "fixtures.json"), "utf8"));
