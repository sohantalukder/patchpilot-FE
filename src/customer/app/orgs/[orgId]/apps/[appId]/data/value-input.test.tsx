import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { choose } from "../../../../../test-utils";
import { ValueInput } from "./value-input";

afterEach(cleanup);

describe("ValueInput", () => {
  it("picks booleans and enum values from a select", async () => {
    const onChange = vi.fn();
    render(<ValueInput label="theme" type="string" value="light" options={["light", "dark"]} onChange={onChange} />);
    await choose(screen.getByLabelText("theme"), "dark");
    expect(onChange).toHaveBeenCalledWith("dark");
    cleanup();
    render(<ValueInput label="enabled" type="bool" value="false" onChange={onChange} error="Server says no." />);
    await choose(screen.getByLabelText("enabled"), "true");
    expect(onChange).toHaveBeenLastCalledWith("true");
    expect(screen.getByText("Server says no.")).toBeTruthy();
  });

  it("edits JSON in a monospace box and numbers in a text field, with the error tied to the field", () => {
    const onChange = vi.fn();
    render(<ValueInput label="theme" type="json" value="{}" onChange={onChange} error="Enter valid JSON." />);
    const box = screen.getByLabelText("theme");
    expect(box.tagName).toBe("TEXTAREA");
    expect(box.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(box, { target: { value: "[1]" } });
    expect(onChange).toHaveBeenCalledWith("[1]");
    cleanup();
    render(<ValueInput label="limit" type="int" value="20" onChange={onChange} />);
    expect(screen.getByLabelText("limit").getAttribute("inputmode")).toBe("numeric");
  });
});
