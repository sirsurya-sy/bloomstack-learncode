import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npx next dev --port 3000",
    url: `${process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000"}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      CONTENT_SOURCE: "seed",
      AUTH_MODE: "local-dev",
      NEXT_PUBLIC_APP_URL:
        process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
      LOCAL_DEV_SESSION_SECRET: "playwright-local-dev-secret-not-for-prod",
    },
  },
});
