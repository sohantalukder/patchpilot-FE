import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { datasetOf } from "./explore-fields";
import { ExploreResults, groupName } from "./explore-results";

afterEach(cleanup);

const ts = (iso: string) => ({ seconds: BigInt(Date.parse(iso) / 1000), nanos: 0 });
const now = new Date("2027-01-01T06:30:00Z");

describe("ExploreResults", () => {
  it("charts the top groups and lists every group with its share", () => {
    render(
      <ExploreResults
        spec={{ dataset: "spans", measure: "p95", groupBy: "description", query: "", days: 3 }}
        dataset={datasetOf("spans")}
        interval="day"
        now={now}
        groups={[{ group: "POST /v1/pay", value: 900, rows: 1n }, { group: "", value: 200, rows: 3n }] as never}
        points={[{ group: "POST /v1/pay", value: 900, time: ts("2027-01-01T00:00:00Z") }] as never}
      />,
    );
    expect(screen.getByText("p95 duration per day, top 2 by description")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Description" })).toBeTruthy();
    expect(screen.getAllByText("900 ms").length).toBeGreaterThan(0);
    expect(within(screen.getByRole("region", { name: "Results" })).getByText("(none)")).toBeTruthy();
    expect(screen.getByText("25.0%")).toBeTruthy();
    expect(screen.getByLabelText(/Dec 31: POST \/v1\/pay no data/)).toBeTruthy();
  });

  it("fills empty buckets with 0 for counts and warns that kept errors are thinned", () => {
    render(
      <ExploreResults
        spec={{ dataset: "errors", measure: "count", groupBy: "", query: "", days: 2 }}
        dataset={datasetOf("errors")}
        interval="hour"
        now={now}
        groups={[{ group: "", value: 3, rows: 3n }] as never}
        points={[{ group: "", value: 3, time: ts("2027-01-01T06:00:00Z") }] as never}
      />,
    );
    expect(screen.getByLabelText(/Jan 1, 05:00.*All 0/)).toBeTruthy();
    expect(screen.getByText(/sampling and caps thin kept errors/)).toBeTruthy();
    expect(groupName("", false)).toBe("All");
  });
});
