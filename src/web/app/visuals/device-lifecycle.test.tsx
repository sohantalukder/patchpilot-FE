import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DeviceLifecycle } from "./device-lifecycle";

describe("DeviceLifecycle", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<DeviceLifecycle />);
    expect(screen.getAllByRole("img", { name: "What happens to an update on a device" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("health window");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(8);
    expect(list.textContent).toContain("keeps running what it has");
  });
});
