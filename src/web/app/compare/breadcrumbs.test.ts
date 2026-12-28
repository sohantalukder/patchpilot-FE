import { describe, expect, it } from "vitest";

import { siteUrl } from "../site";
import { breadcrumbs } from "./breadcrumbs";

describe("breadcrumbs", () => {
  it("starts at Home and numbers each step", () => {
    const data = breadcrumbs([{ name: "Compare", path: "/compare" }]);
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Compare", item: `${siteUrl}/compare` },
    ]);
  });
});
