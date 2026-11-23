const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  // A test.only left in a commit would silently skip the rest of the suite in CI.
  forbidOnly: !!process.env.CI,
  // Each example's screenshot is its expected.png, which the doc page links.
  // Scoped to toHaveScreenshot, so no other snapshot is written into static/.
  expect: { toHaveScreenshot: { pathTemplate: 'static/examples/{arg}{ext}' } },
  // The same command people run (npm run serve), on the test port. It serves
  // build/ as GitHub Pages does; see scripts/serve-build.mjs for why
  // docusaurus serve won't do.
  webServer: {
    command: 'npm run serve -- --port 3210 --host 127.0.0.1',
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
