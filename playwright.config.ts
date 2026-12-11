import { defineConfig, devices } from "@playwright/test";

import { productionURL } from "./e2e/support/production.ts";

const host = "127.0.0.1";
const port = 4175;
const baseURL = `http://${host}:${port}`;
const productionSpecs = /(?:^|[/\\])(?:[^/\\]+-)?production\.spec\.ts$/;
const profile = process.env.PLAYWRIGHT_PROFILE ?? "all";
if (profile !== "all" && profile !== "development" && profile !== "production") {
  throw new Error("PLAYWRIGHT_PROFILE must be all, development or production.");
}

function devServer(port: number, apiBaseUrl: string) {
  return {
    // These fixtures intentionally run the same Vite project on separate ports.
    command: `pnpm dev --host ${host} --port ${port} --strictPort --bypass-lock`,
    url: `http://${host}:${port}`,
    env: {
      VITE_API_BASE_URL: apiBaseUrl,
      VITE_MOCK_MODE: "on",
      VITE_MOCK_SCENARIO: "success",
    },
    reuseExistingServer: false,
  };
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: profile === "production" ? productionSpecs : "**/*.spec.ts",
  testIgnore: profile === "development" ? productionSpecs : undefined,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["html", { open: "never" }], ["github"]]
    : [["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      grep: /@compat/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      grep: /@compat/,
      use: { ...devices["Desktop Safari"] },
    },
  ],
  webServer: [
    ...(profile === "production"
      ? []
      : [
          devServer(port, ""),
          devServer(4176, "http://127.0.0.1:4177/service/v1///"),
          devServer(4178, "https://fixture:invalid-config-marker@example.test"),
        ]),
    ...(profile === "development"
      ? []
      : [
          {
            command: "pnpm preview --host 127.0.0.1 --port 4179 --strictPort",
            url: productionURL,
            reuseExistingServer: false,
          },
        ]),
  ],
});
