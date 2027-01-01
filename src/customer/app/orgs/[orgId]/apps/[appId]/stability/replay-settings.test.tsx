import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithClient, resetApi } from "../../../../../test-utils";
import { ReplaySettings, replayRateLabel } from "./replay-settings";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ReplaySettings", () => {
  it("names rates and warns when frames are off", () => {
    expect(replayRateLabel(0)).toBe("Off");
    expect(replayRateLabel(0.05)).toBe("5% of sessions");
    renderWithClient(<ReplaySettings orgId="o1" appId="a1" setup={{ replaySampleRate: 0.1, captureVideo: false } as never} canEdit={false} />);
    expect(screen.getByText("10% of sessions")).toBeTruthy();
    expect(screen.getByText(/Frames before errors are off/)).toBeTruthy();
  });
});
