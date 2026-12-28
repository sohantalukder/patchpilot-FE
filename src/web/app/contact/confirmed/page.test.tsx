import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page, { metadata } from "./page";

afterEach(cleanup);

const show = async (status?: string) => render(await Page({ searchParams: Promise.resolve(status ? { status } : {}) }));

describe("Contact confirmed page", () => {
  it("thanks the sender once the link worked", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Thanks, we have your message");
    expect(screen.queryByRole("link", { name: "Send the form again" })).toBeNull();
    expect(screen.getByRole("link", { name: "Back to Support" }).getAttribute("href")).toBe("/support");
  });

  it("explains an expired or used link and offers the form again", async () => {
    await show("expired");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("This link doesn't work");
    expect(screen.getByRole("link", { name: "Send the form again" }).getAttribute("href")).toBe("/support#contact-form");
  });

  it("stays out of search results", () => {
    expect(metadata.robots).toEqual({ index: false });
  });
});
