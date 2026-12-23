import { describe, expect, it } from "vitest";
import { apiOrigin } from "../next.js";

describe("apiOrigin", () => {
  it("accepts a local http origin in development and production", () => {
    expect(apiOrigin({ X_API_ORIGIN: "http://127.0.0.1:8080" }, "X_API_ORIGIN")).toBe("http://127.0.0.1:8080");
    expect(apiOrigin({ X_API_ORIGIN: "http://localhost:8080", NODE_ENV: "production" }, "X_API_ORIGIN")).toBe("http://localhost:8080");
  });

  it("accepts https anywhere", () => {
    expect(apiOrigin({ X_API_ORIGIN: "https://api.internal.example", NODE_ENV: "production" }, "X_API_ORIGIN")).toBe("https://api.internal.example");
  });

  it("requires a value", () => {
    expect(() => apiOrigin({}, "X_API_ORIGIN")).toThrow(/X_API_ORIGIN is required/);
  });

  it("rejects plain http to a remote host in production", () => {
    expect(() => apiOrigin({ X_API_ORIGIN: "http://api.internal.example", NODE_ENV: "production" }, "X_API_ORIGIN")).toThrow(/https/);
  });

  it.each([
    "api.example.com",
    "ftp://api.example.com",
    "https://user:pw@api.example.com",
    "https://api.example.com/v1",
    "https://api.example.com/?x=1",
  ])("rejects %s", (value) => {
    expect(() => apiOrigin({ X_API_ORIGIN: value }, "X_API_ORIGIN")).toThrow();
  });

  it("never echoes the configured value in errors", () => {
    expect(() => apiOrigin({ X_API_ORIGIN: "https://user:hunter2@api.example.com" }, "X_API_ORIGIN")).toThrow(/^(?!.*hunter2)/s);
  });
});
