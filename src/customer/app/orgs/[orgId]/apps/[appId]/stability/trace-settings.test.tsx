import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { rateLabel, TraceSettings } from "./trace-settings";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("TraceSettings", () => {
  it("lets owners set the rate", async () => {
    reply("SetTraceSampleRate", ok({ rate: 0.1 }));
    renderWithClient(<TraceSettings orgId="o1" appId="a1" setup={{ traceSampleRate: 0 } as never} canEdit />);
    await choose(screen.getByRole("combobox", { name: "Trace sample rate" }), "10% of traces");
    await waitFor(() => expect(bodies.SetTraceSampleRate?.[0]).toEqual({ organizationId: "o1", appId: "a1", rate: 0.1 }));
  });

  it("shows the rate to others, and words rates", () => {
    renderWithClient(<TraceSettings orgId="o1" appId="a1" setup={{ traceSampleRate: 0.25 } as never} canEdit={false} />);
    expect(screen.getByText("25% of traces")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(rateLabel(0)).toBe("Off");
    expect(rateLabel(0.015)).toBe("1.5% of traces");
  });
});
