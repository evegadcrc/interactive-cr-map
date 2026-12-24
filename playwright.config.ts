import { defineConfig, devices } from "@playwright/test";
const PORT = 3107;
export default defineConfig({
  testDir: "e2e", fullyParallel: true, workers: 7, timeout: 40_000, reporter: "line",
  use: { channel: "chrome", baseURL: `http://127.0.0.1:${PORT}`, launchOptions: { args: ["--use-angle=metal", "--ignore-gpu-blocklist"] } },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 850 } } },
  ],
  webServer: { command: `pnpm exec next start -H 127.0.0.1 -p ${PORT}`, port: PORT, reuseExistingServer: false },
});
