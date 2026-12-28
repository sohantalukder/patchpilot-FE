import { afterEach, describe, expect, it, vi } from "vitest";

async function load() {
  vi.resetModules();
  return import("./console-url");
}

describe("console links", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("use the local console in development when none is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONSOLE_URL", "");
    const m = await load();
    expect(m.signUpUrl).toBe("http://127.0.0.1:3000/api/v1/auth/login?returnTo=%2F&signup=true");
  });

  it("point at the get started page in a production build without a console", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONSOLE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    const m = await load();
    expect(m.consoleUrl).toBeUndefined();
    expect(m.signInUrl).toBe("/docs/get-started#create-account");
    expect(m.signUpUrl).toBe("/docs/get-started#create-account");
  });

  it("go to the console's login, and its sign-up form with signup=true", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONSOLE_URL", "https://app.example.com/");
    const m = await load();
    expect(m.signInUrl).toBe("https://app.example.com/api/v1/auth/login?returnTo=%2F");
    expect(m.signUpUrl).toBe("https://app.example.com/api/v1/auth/login?returnTo=%2F&signup=true");
  });
});
