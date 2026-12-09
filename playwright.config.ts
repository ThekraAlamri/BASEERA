import { defineConfig } from "@playwright/test";
const external = process.env.BASEERA_TEST_URL;
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: external ?? "http://127.0.0.1:4173",
    headless: true,
    launchOptions: { executablePath: process.env.BASEERA_CHROMIUM },
  },
  webServer: external
    ? undefined
    : {
        command: "npm run preview -- --port 4173",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env.CI,
      },
});
