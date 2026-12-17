import { defineConfig } from "@playwright/test";
import path from 'node:path';

const evidence = process.env.SODPUB_TEST_OUTPUT_DIR ?? '../../data';

export default defineConfig({
  testDir: "./tests",
  outputDir: path.join(evidence, 'browser-review-results'),
  reporter: [
    ["list"],
    ["json", { outputFile: path.join(evidence, 'browser-review-summary.json') }],
    ["html", { outputFolder: path.join(evidence, 'browser-review-report'), open: "never" }]
  ],
  fullyParallel: false,
  workers: 1,
  // Integration cases can complete multiple real queued exports and reloads.
  // Individual UI expectations and queue polls retain their shorter deadlines.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: { baseURL: "http://127.0.0.1:5187", browserName: "chromium", trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: [
    { command: "node tests/server.mjs", url: "http://127.0.0.1:18080/health", reuseExistingServer: false },
    { command: "node tests/frontendServer.mjs", url: "http://127.0.0.1:5187", reuseExistingServer: false,
      env: { VITE_API_BASE_URL: "http://127.0.0.1:18080", VITE_API_TOKEN: "sodpub-browser-test-token" } }
  ]
});
