import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StatusIndicator } from "./status-indicator";

afterEach(cleanup);

describe("StatusIndicator", () => {
  it("announces the state as text in a live region", () => {
    render(<StatusIndicator service="Customer API" state="unreachable" />);
    expect(screen.getByRole("status").textContent).toContain("Unreachable");
    expect(screen.getByRole("heading", { name: "Customer API" })).toBeTruthy();
    expect(screen.getByText("Not checked yet")).toBeTruthy();
  });

  it("names the section by its heading", () => {
    render(<StatusIndicator service="Staff API" state="ready" />);
    expect(screen.getByRole("region", { name: "Staff API" })).toBeTruthy();
  });

  it("shows when it last checked, as a machine-readable time", () => {
    const at = new Date("2026-12-23T10:00:00Z");
    const { container } = render(<StatusIndicator service="API" state="ready" checkedAt={at} />);
    expect(container.querySelector("time")?.getAttribute("dateTime")).toBe(at.toISOString());
  });

  it("retries on click and disables the button while a check runs", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<StatusIndicator service="API" state="not_ready" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<StatusIndicator service="API" state="checking" onRetry={onRetry} retrying />);
    expect((screen.getByRole("button", { name: "Checking…" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
