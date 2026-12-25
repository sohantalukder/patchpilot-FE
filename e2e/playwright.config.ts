import { defineConfig, devices } from "@playwright/test";

/**
 * P9 gate suite against the local stack (patchpilot-BE `make dev` plus the four services, and both console dev
 * servers). One worker: the flows share an organization and run in order. See README.md.
 */
export default defineConfig({
  testDir: "tests",
  globalSetup: "./global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  outputDir: ".state/results",
  use: { ...devices["Desktop Chrome"], trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", testIgnore: /shots\.spec\.ts/ },
    { name: "webkit", testMatch: /sign-in\.spec\.ts/, use: { ...devices["Desktop Safari"] } },
    { name: "shots", testMatch: /shots\.spec\.ts/ },
  ],
});
