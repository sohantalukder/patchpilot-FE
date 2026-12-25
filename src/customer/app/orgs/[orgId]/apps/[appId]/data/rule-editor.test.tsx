import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { choose } from "../../../../../test-utils";
import { flagErrors, newFlag, newRule, type RuleDraft } from "./flag-model";
import { RuleEditor } from "./rule-editor";

afterEach(cleanup);

const changed = vi.fn<(rule: RuleDraft) => void>();
const latest = () => changed.mock.lastCall![0];
function Harness({ start = newRule("on") }: { start?: RuleDraft }) {
  const [rule, setRule] = useState(start);
  const errors = flagErrors([{ ...newFlag(), key: "f", rules: [rule] }]);
  return <RuleEditor name="Rule 1 of f" rule={rule} variants={["on", "off"]} onChange={(r) => (setRule(r), changed(r))} readOnly={false} error={(p) => errors[`0.r0.${p}`]} />;
}

describe("RuleEditor", () => {
  it("edits conditions: the operator follows the field, attributes take a name, in takes a list", async () => {
    render(<Harness />);
    await choose(screen.getByLabelText("Field"), "App version");
    expect(latest().conditions[0]).toEqual({ field: "appVersion", op: "gte", name: "", value: "" });
    fireEvent.change(screen.getByLabelText("Value"), { target: { value: "2.0-beta" } });
    expect(screen.getByText("A version like 2, 2.1 or 2.1.0.")).toBeTruthy();
    await choose(screen.getByLabelText("Field"), "Attribute");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "tier" } });
    await choose(screen.getByLabelText("Operator"), "is one of");
    fireEvent.change(screen.getByLabelText("Values"), { target: { value: "gold, platinum" } });
    expect(latest().conditions[0]).toEqual({ field: "attribute", op: "in", name: "tier", value: "gold, platinum" });
    fireEvent.click(screen.getByRole("button", { name: "Remove condition 1 of Rule 1 of f" }));
    expect(screen.getByText("Matches every device.")).toBeTruthy();
  });

  it("splits by percentage and says when the parts don't add up to 100%", async () => {
    render(<Harness />);
    await choose(screen.getByLabelText("Serve"), "A percentage split");
    expect(latest().split).toEqual([
      { variant: "on", percent: "50" },
      { variant: "off", percent: "50" },
    ]);
    expect(screen.getByText(/Adds up to 100%/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Part 2 percent"), { target: { value: "25.5" } });
    expect(screen.getByText("The parts add up to 75.5%; they must add up to 100%.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add part" }));
    await choose(screen.getAllByLabelText("Part 3 variant")[0]!, "on");
    expect(screen.getByText("Each variant once per split.")).toBeTruthy();
  });
});
