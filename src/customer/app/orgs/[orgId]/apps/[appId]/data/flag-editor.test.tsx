import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { choose } from "../../../../../test-utils";
import { FlagEditor } from "./flag-editor";
import { flagErrors, newFlag, type FlagDraft } from "./flag-model";

afterEach(cleanup);

const changed = vi.fn<(flags: FlagDraft[]) => void>();
const latest = () => changed.mock.lastCall![0];
function Harness({ start = [], readOnly = false }: { start?: FlagDraft[]; readOnly?: boolean }) {
  const [flags, setFlags] = useState(start);
  return <FlagEditor flags={flags} onChange={(f) => (setFlags(f), changed(f))} errors={flagErrors(flags)} readOnly={readOnly} />;
}

describe("FlagEditor", () => {
  it("adds a flag with on/off variants and shows problems at their fields", async () => {
    render(<Harness />);
    expect(screen.getByText("No flags yet.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add flag" }));
    expect(screen.getByText(/Start with a lowercase letter/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Flag key"), { target: { value: "dark_mode" } });
    expect(screen.queryByText(/Start with a lowercase letter/)).toBeNull();
    const second = screen.getByRole("group", { name: "Variant 2" });
    fireEvent.change(within(second).getByLabelText("Name"), { target: { value: "on" } });
    fireEvent.change(within(screen.getByRole("group", { name: "Variant 1" })).getByLabelText("Name"), { target: { value: "on" } });
    expect(screen.getAllByText("Another variant has this name.")).toHaveLength(1);
    expect(latest()[0]?.key).toBe("dark_mode");
  });

  it("resets variant values when the type changes, and adds ordered rules", async () => {
    render(<Harness start={[{ ...newFlag(), key: "limit" }]} />);
    await choose(screen.getByLabelText("Value type"), "Integer");
    expect(latest()[0]?.variants.map((v) => v.value)).toEqual(["0", "0"]);
    fireEvent.change(within(screen.getByRole("group", { name: "Variant 1" })).getByLabelText("Value"), { target: { value: "1.5" } });
    expect(screen.getByText("Enter a whole number such as 20 or -3.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add rule" }));
    fireEvent.click(screen.getByRole("button", { name: "Add rule" }));
    fireEvent.change(within(screen.getByRole("group", { name: "Rule 2 of limit" })).getByLabelText("Value"), { target: { value: "ios" } });
    fireEvent.click(screen.getByRole("button", { name: "Move Rule 2 of limit up" }));
    expect(latest()[0]?.rules.map((r) => r.conditions[0]?.value)).toEqual(["ios", "android"]);
  });

  it("is read-only for members without data.write", () => {
    render(<Harness start={[{ ...newFlag(), key: "dark_mode", rules: [] }]} readOnly />);
    expect(screen.getByLabelText("Flag key").closest("fieldset")?.disabled).toBe(true);
    for (const name of ["Add flag", "Add rule", "Add variant", "Remove flag"]) expect(screen.queryByRole("button", { name })).toBeNull();
  });
});
