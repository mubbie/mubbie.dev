// Browser tests: npm run test:browser
// Starts the local worker automatically (or reuses one already running on the port).
// PORT=8790 npm run test:browser tests this checkout while another dev server holds :8787.
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT) || 8787;

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.mjs$/,
  fullyParallel: true,
  reporter: [['list']],
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx wrangler dev --port ${PORT} --local`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
  ],
});
