import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ToastProvider, useToast } from "./toast";

afterEach(cleanup);

function Saver() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast("Saved.")}>
      Save
    </button>
  );
}

describe("toast", () => {
  it("shows a message that can be dismissed", async () => {
    render(
      <ToastProvider>
        <Saver />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await expect.poll(() => screen.queryByText("Saved.")).toBeNull();
  });
});
