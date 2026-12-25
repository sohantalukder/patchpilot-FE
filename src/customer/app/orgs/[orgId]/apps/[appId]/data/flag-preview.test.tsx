import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { choose } from "../../../../../test-utils";
import { flagDrafts } from "./flag-model";
import { FlagPreview } from "./flag-preview";
import vectors from "./flag-vectors.json";

afterEach(cleanup);

const appId = vectors.cases[0]!.context.appId;
const flags = flagDrafts(JSON.stringify(vectors.flags));
const show = (valid = true) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FlagPreview appId={appId} flags={flags} valid={valid} />
    </QueryClientProvider>,
  );
const row = (key: string) => screen.getByRole("row", { name: new RegExp(key.replace(".", "\\.")) });

describe("FlagPreview", () => {
  it("evaluates every flag for the sample device like the SDKs do", async () => {
    show();
    await screen.findByRole("table");
    expect(row("min_version").textContent).toBe("min_versionoldRule 2 matches");
    fireEvent.change(screen.getByLabelText("App version"), { target: { value: "1.5" } });
    expect(await within(row("min_version")).findByText("No rule matches: the default")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Channel"), { target: { value: "beta" } });
    expect(await within(row("checkout.v2")).findByText("beta")).toBeTruthy();
    expect(row("checkout.v2").textContent).toContain("Rule 1 matches");
  });

  it("shows the split bucket from the vectors for an installation on a bucket edge", async () => {
    const edge = vectors.cases.find((c) => c.name === "banner split at bucket 2499")!;
    show();
    await screen.findByRole("table");
    fireEvent.change(screen.getByLabelText("Installation"), { target: { value: edge.context.installationId } });
    expect(await within(row("banner")).findByText(/bucket 2499 of 10,000/)).toBeTruthy();
    expect(within(row("banner")).getByText(edge.expect)).toBeTruthy();
    await choose(screen.getByLabelText("Platform"), "iOS");
    expect(await within(row("banner")).findByText("No rule matches: the default")).toBeTruthy();
  });

  it("waits for valid flags and reads attributes as name=value lines", async () => {
    show(false);
    expect(screen.getByText("Fix the flags above to see what this device would get.")).toBeTruthy();
    cleanup();
    show();
    await screen.findByRole("table");
    await choose(screen.getByLabelText("Platform"), "iOS");
    fireEvent.change(screen.getByLabelText("Attributes"), { target: { value: "tier=platinum\nnot a pair" } });
    expect(await within(row("checkout.v2")).findByText("gold")).toBeTruthy();
  });
});
