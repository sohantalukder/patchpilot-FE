import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ApiStatusPanel } from "./api-status-panel";

afterEach(cleanup);

function withClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("ApiStatusPanel", () => {
  it("shows Operational when the API reports ready", async () => {
    withClient(<ApiStatusPanel service="Customer API" check={async () => true} />);
    expect(await screen.findByText("Operational")).toBeTruthy();
  });

  it("shows Degraded when the API is up but not ready", async () => {
    withClient(<ApiStatusPanel service="Customer API" check={async () => false} />);
    expect(await screen.findByText("Degraded")).toBeTruthy();
  });

  it("shows Unreachable when the check fails, without leaking the error", async () => {
    withClient(
      <ApiStatusPanel
        service="Customer API"
        check={async () => {
          throw new Error("connect ECONNREFUSED 10.0.0.5:8080");
        }}
      />,
    );
    expect(await screen.findByText("Unreachable", {}, { timeout: 5000 })).toBeTruthy();
    expect(document.body.textContent).not.toContain("10.0.0.5");
  });
});
