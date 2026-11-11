import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  // Every spec reads and writes the same content fixture folder, so they run one at a time.
  workers: 1,
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "npm run dev -- --port 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    env: { LOLMECHS_CONTENT_DIR: "tests/e2e/fixtures/content", NEXT_DIST_DIR: ".next-e2e" },
  },
});
