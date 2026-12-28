import { readFileSync } from "node:fs";
import { join } from "node:path";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { answers, PopularAnswers } from "./popular-answers";

afterEach(cleanup);

describe("PopularAnswers", () => {
  it("links to docs sections that exist", () => {
    for (const a of answers) {
      const [path = "", id] = a.href.split("#");
      const source = readFileSync(join(__dirname, "..", path.replace(/^\//, ""), "page.tsx"), "utf8");
      expect(source, a.href).toContain(`id="${id}"`);
    }
  });

  it("renders every answer as a link", () => {
    render(<PopularAnswers />);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(answers.map((a) => a.href));
  });
});
