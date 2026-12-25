import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FilePicker, formatBytes, type PickedFile } from "./file-picker";

afterEach(cleanup);

const files: PickedFile[] = [
  { key: "a", name: "shot.png", size: 2048, state: "queued" },
  { key: "b", name: "crash.log", size: 10, state: "checking" },
  { key: "c", name: "fake.png", size: 10, state: "failed", note: "the file's contents are not image/png" },
  { key: "d", name: "export.zip", size: 3 * 1024 * 1024, state: "attached" },
];

describe("FilePicker", () => {
  it("hands picked files to the caller through a labelled input", () => {
    const onPick = vi.fn();
    render(<FilePicker label="Attach files" files={[]} onPick={onPick} onRemove={() => {}} accept=".png" hint="Up to 5 files" />);
    const input = screen.getByLabelText("Attach files") as HTMLInputElement;
    expect(input.getAttribute("accept")).toBe(".png");
    expect(screen.getByText("Up to 5 files")).toBeTruthy();
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onPick).toHaveBeenCalledWith([file]);
  });

  it("shows each file's state and lets only queued files be removed", () => {
    const onRemove = vi.fn();
    render(<FilePicker label="Attach files" files={files} onPick={() => {}} onRemove={onRemove} accept=".png" hint="x" />);
    for (const t of ["Ready to send", "Checking…", "Not attached", "Attached"]) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Remove/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Remove shot.png" }));
    expect(onRemove).toHaveBeenCalledWith("a");
    expect(screen.getByText("fake.png: the file's contents are not image/png")).toBeTruthy();
  });

  it("announces a refused pick instead of the hint", () => {
    render(<FilePicker label="Attach files" files={[]} onPick={() => {}} onRemove={() => {}} accept=".png" hint="x" error="At most 5 files." />);
    expect(screen.getByRole("alert").textContent).toBe("At most 5 files.");
  });

  it("formats sizes", () => {
    expect([formatBytes(10), formatBytes(1536), formatBytes(10 * 1024 * 1024)]).toEqual(["10 B", "1.5 KB", "10 MB"]);
  });
});
