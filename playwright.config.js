const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  webServer: {
    command: 'npm run serve -- --port 3210 --host 127.0.0.1 --no-open',
    url: 'http://127.0.0.1:3210/docs/',
    reuseExistingServer: false,
    timeout: 60000,
  },
  use: { baseURL: 'http://127.0.0.1:3210' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
});
