import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  workers: 2,
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: process.env.TOUR_TEST_URL ?? "https://touroptima.test",
    viewport: { width: 1440, height: 960 },
    launchOptions: {
      executablePath: process.env.TOUR_TEST_BROWSER || undefined,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    },
  },
});
