import { describe, expect, it } from "vitest";

import { locationTitle } from "./location-title";

describe("locationTitle", () => {
  it("names the sidebar section, including its detail pages", () => {
    expect(locationTitle("/logs")).toBe("Logs");
    expect(locationTitle("/logs/42")).toBe("Logs");
    expect(locationTitle("/tickets/t1")).toBe("Tickets");
    expect(locationTitle("/contact/c1")).toBe("Contact requests");
    expect(locationTitle("/support/o1")).toBe("Support access");
    expect(locationTitle("/staff")).toBe("Staff roles");
  });

  it("falls back to Overview", () => {
    expect(locationTitle("/")).toBe("Overview");
    expect(locationTitle("/nowhere")).toBe("Overview");
    expect(locationTitle("/constructor")).toBe("Overview");
  });
});
