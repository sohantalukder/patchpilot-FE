import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { queryKeys } from "./issue-query";
import { QuerySearchBox } from "./query-search-box";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function Box({ start = "" }: { start?: string }) {
  const [q, setQ] = useState(start);
  return (
    <>
      <QuerySearchBox orgId="o1" appId="a1" days={14} value={q} onChange={setQ} keys={queryKeys} remote label="Search issues" placeholder="Search" />
      <output aria-label="Query">{q}</output>
    </>
  );
}

const query = () => screen.getByRole("status", { name: "Query" }).textContent;

const type = (text: string) => fireEvent.change(screen.getByRole("combobox", { name: "Search issues" }), { target: { value: text } });
const key = (k: string) => fireEvent.keyDown(screen.getByRole("combobox", { name: "Search issues" }), { key: k });

describe("QuerySearchBox", () => {
  it("suggests keys, then values, and adds the chosen term as a chip", async () => {
    reply("SuggestIssueSearch", ok({ values: [{ value: "flavor", events: "3" }] }));
    renderWithClient(<Box />);
    fireEvent.focus(screen.getByRole("combobox", { name: "Search issues" }));
    type("pri");
    fireEvent.mouseDown(screen.getByRole("option", { name: /priority:/ }));
    expect((screen.getByRole("combobox", { name: "Search issues" }) as HTMLInputElement).value).toBe("priority:");
    fireEvent.mouseDown(screen.getByRole("option", { name: /high/ }));
    expect(query()).toBe("priority:high");
    expect(screen.getByRole("button", { name: "Remove priority:high" })).toBeTruthy();
    type("fla");
    expect(await screen.findByRole("option", { name: /flavor:.*Custom tag/ })).toBeTruthy();
  });

  it("asks the API for event values and quotes ones with spaces", async () => {
    reply("SuggestIssueSearch", ok({ values: [{ value: "Pixel 8", events: "1204" }] }));
    renderWithClient(<Box start="is:unresolved" />);
    fireEvent.focus(screen.getByRole("combobox", { name: "Search issues" }));
    type("!device:pix");
    expect(await screen.findByRole("option", { name: /Pixel 8.*1,204 events/ })).toBeTruthy();
    await waitFor(() => expect(bodies.SuggestIssueSearch?.some((b) => (b as { key: string; text: string }).key === "device" && (b as { text: string }).text === "pix")).toBe(true));
    key("ArrowDown");
    key("Enter");
    expect(query()).toBe('is:unresolved !device:"Pixel 8"');
  });

  it("adds typed text on Enter, and Backspace takes the last chip back for editing", () => {
    renderWithClient(<Box start="is:unresolved" />);
    type("timeout");
    key("Enter");
    expect(query()).toBe("is:unresolved timeout");
    key("Backspace");
    expect(query()).toBe("is:unresolved");
    expect((screen.getByRole("combobox", { name: "Search issues" }) as HTMLInputElement).value).toBe("timeout");
    fireEvent.click(screen.getByRole("button", { name: "Remove is:unresolved" }));
    expect(query()).toBe("");
  });
});
