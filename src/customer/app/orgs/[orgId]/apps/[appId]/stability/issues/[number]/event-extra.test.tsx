import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AdditionalData, countViews, extraText, ViewHierarchy } from "./event-extra";

afterEach(cleanup);

const tree = {
  class: "DecorView", identifier: "", x: 0, y: 0, width: 390, height: 844, visible: true,
  children: [{ class: "Button", identifier: "pay", x: 10, y: 700, width: 370, height: 44, visible: true, children: [] }, { class: "Spinner", identifier: "", x: 0, y: 0, width: 24, height: 24, visible: false, children: [] }],
};

describe("event extra sections", () => {
  it("reads extra values as text", () => {
    expect(extraText('"4 items"')).toBe("4 items");
    expect(extraText("12.5")).toBe("12.5");
    expect(extraText("true")).toBe("true");
  });

  it("lists the app's additional data by key, and nothing without any", () => {
    const { container, rerender } = render(<AdditionalData event={{ extra: { total: "12.5", cart: '"4 items"' } } as never} />);
    expect(screen.getByText("Additional data")).toBeTruthy();
    expect([...container.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["cart", "total"]);
    expect(screen.getByText("4 items")).toBeTruthy();
    rerender(<AdditionalData event={{ extra: {} } as never} />);
    expect(screen.queryByText("Additional data")).toBeNull();
  });

  it("draws the view tree with identifiers, frames and hidden views marked", () => {
    expect(countViews(tree as never)).toBe(3);
    render(<ViewHierarchy event={{ viewHierarchy: tree } as never} />);
    expect(screen.getByText("3 views")).toBeTruthy();
    expect(screen.getByText("#pay")).toBeTruthy();
    expect(screen.getByText("10,700 370×44")).toBeTruthy();
    expect(screen.getByText("(hidden)")).toBeTruthy();
  });
});
