const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  // Each example's screenshot is its expected.png, which the doc page links.
  snapshotPathTemplate: 'static/examples/{arg}{ext}',
  // Serves build/ as GitHub Pages does; see scripts/serve-build.mjs for why
  // docusaurus serve won't do.
  webServer: {
    command: 'node scripts/serve-build.mjs --port 3210 --host 127.0.0.1',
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
