import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export const MOCK_API_PORT = 4010;

// Browser tests against a production build (node_modules/next/dist/docs/app/guides/testing/playwright.md).
// The UI gallery is enabled for this build only.
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      // Stands in for the API, including for server-side session checks.
      command: `node e2e/mock-api.mjs`,
      url: `http://localhost:${MOCK_API_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      env: { MOCK_API_PORT: String(MOCK_API_PORT), MOCK_API_ORIGIN: `http://localhost:${PORT}` },
    },
    {
      command: `npm run build && npm run start -- -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ENABLE_UI_GALLERY: "true",
        NEXT_PUBLIC_API_URL: `http://localhost:${MOCK_API_PORT}`,
      },
    },
  ],
});
