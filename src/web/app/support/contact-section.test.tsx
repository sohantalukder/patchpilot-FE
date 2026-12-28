import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContactSection } from "./contact-section";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("topic=security") }));

afterEach(cleanup);

describe("ContactSection", () => {
  it("is the #contact-form target, with the form, the three steps and the retention note", () => {
    const { container } = render(<ContactSection />);
    expect(container.querySelector("section")?.id).toBe("contact-form");
    expect((screen.getByLabelText("Topic") as HTMLSelectElement).value).toBe("security");
    expect(screen.getAllByRole("listitem").map((li) => li.querySelector("p")?.textContent)).toEqual(["Send the form", "Confirm your email", "We reply by email"]);
    expect(screen.getByText(/within 30 minutes/)).toBeTruthy();
    expect(screen.getByText(/delete the message after 3\s+days/)).toBeTruthy();
    expect(screen.getByText(/keep it for 12 months/)).toBeTruthy();
  });
});
