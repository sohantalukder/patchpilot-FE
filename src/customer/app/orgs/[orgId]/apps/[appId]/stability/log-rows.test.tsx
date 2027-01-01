import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithClient } from "../../../../../test-utils";
import { LogRows } from "./log-rows";

afterEach(cleanup);

const log = (id: string, extra: object = {}) =>
  ({
    id,
    time: { seconds: BigInt(1798700000), nanos: 0 },
    severity: "warning",
    logger: "net",
    body: "cache miss for cart 42",
    truncated: false,
    attributes: { tier: "gold", retry: "2" },
    sessionId: "0194a000-0000-7000-8000-000000000001",
    installation: "00ab00ab00ab00ab",
    platform: "android",
    appVersion: "4.2.0",
    appBuild: "412",
    channel: "production",
    screen: "/cart",
    device: { model: "Pixel 8", osVersion: "15" },
    sdk: "flutter 0.1.0",
    verified: true,
    debug: false,
    ...extra,
  }) as never;

describe("LogRows", () => {
  it("shows each line and opens it to its attributes and origin", () => {
    const onSession = vi.fn();
    renderWithClient(<LogRows orgId="o1" appId="a1" logs={[log("l1"), log("l2", { severity: "error", body: "boom", truncated: true, verified: false })]} onSession={onSession} />);
    expect(screen.getByText("warning")).toBeTruthy();
    expect(screen.getByText("(cut by the device)")).toBeTruthy();
    const row = screen.getByRole("button", { name: /cache miss for cart 42/ });
    expect(row.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("tier")).toBeTruthy();
    expect(screen.getByText("gold")).toBeTruthy();
    expect(screen.getByText("4.2.0 (412)")).toBeTruthy();
    expect(screen.getByText("Android · Pixel 8 · OS 15")).toBeTruthy();
    expect(screen.getByRole("link", { name: "00ab00ab00ab00ab" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations/00ab00ab00ab00ab");
    fireEvent.click(screen.getByRole("button", { name: "0194a000-0000-7000-8000-000000000001" }));
    expect(onSession).toHaveBeenCalledWith("0194a000-0000-7000-8000-000000000001");
  });

  it("links a session to the Logs page when it isn't one already", () => {
    renderWithClient(<LogRows orgId="o1" appId="a1" logs={[log("l1")]} />);
    fireEvent.click(screen.getByRole("button", { name: /cache miss/ }));
    expect(screen.getByRole("link", { name: "0194a000-0000-7000-8000-000000000001" }).getAttribute("href")).toBe(
      "/orgs/o1/apps/a1/stability/logs?q=session%3A0194a000-0000-7000-8000-000000000001",
    );
  });
});
