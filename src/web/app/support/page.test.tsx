import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Page, { metadata } from "./page";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("topic=security") }));

afterEach(cleanup);

describe("Support page", () => {
  it("has one h1, the paths, the answers, the form and what to expect", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["How can we help?"]);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Choose your path", "Common questions", "Write to us", "What to expect"]);
    expect(document.getElementById("contact-form")?.tagName).toBe("SECTION");
    expect(screen.getByRole("button", { name: "Send message" })).toBeTruthy();
    expect(screen.getByText(/no service level agreement/)).toBeTruthy();
  });

  it("uses the title template, its own canonical URL and breadcrumbs", () => {
    render(<Page />);
    expect(metadata.title).toBe("Support");
    expect(metadata.alternates?.canonical).toBe("/support");
    const ld = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual(["Home", "Support"]);
  });
});
