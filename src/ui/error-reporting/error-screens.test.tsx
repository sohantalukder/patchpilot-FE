import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ErrorScreen, NotFoundScreen } from "./error-screens";
import { resetForTest } from "./report";

const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));

beforeEach(() => {
  resetForTest();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("error screens", () => {
  it("reports a caught error once and offers to try again", () => {
    const retry = vi.fn();
    render(<ErrorScreen app="customer" endpoint="/api/v1/client-errors" error={Object.assign(new Error("x"), { digest: "abc123" })} retry={retry} />);
    expect(screen.getByRole("alert").textContent).toContain("Reference abc123");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("links home from a missing page", () => {
    render(<NotFoundScreen home="/" homeLabel="Back home" />);
    expect(screen.getByRole("link", { name: "Back home" }).getAttribute("href")).toBe("/");
  });
});
