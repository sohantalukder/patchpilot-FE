import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithClient, resetApi } from "../../../../../test-utils";
import { ProfileSettings, profileRateLabel } from "./profile-settings";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ProfileSettings", () => {
  it("names rates and warns when tracing is off", () => {
    expect(profileRateLabel(0)).toBe("Off");
    expect(profileRateLabel(0.25)).toBe("25% of sampled screens");
    renderWithClient(<ProfileSettings orgId="o1" appId="a1" setup={{ profileSampleRate: 0.5, traceSampleRate: 0 } as never} canEdit={false} />);
    expect(screen.getByText("50% of sampled screens")).toBeTruthy();
    expect(screen.getByText(/Tracing is off/)).toBeTruthy();
  });
});
