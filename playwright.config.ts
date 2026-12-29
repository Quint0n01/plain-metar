import { defineConfig, devices } from "@playwright/test";

const siteUrl = "http://localhost:3100";
const weatherUrl = "http://localhost:3101";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: siteUrl,
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "node tests/e2e/fake-weather.mts",
      url: weatherUrl,
    },
    {
      command: "pnpm build && pnpm start --port 3100",
      url: siteUrl,
      timeout: 180_000,
      env: { WEATHER_URL: weatherUrl },
    },
  ],
});
