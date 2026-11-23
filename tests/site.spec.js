const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { routeCdn } = require('./cdn');

function chartPages() {
  const dir = path.join(__dirname, '..', 'docs', 'charts');
  return fs.readdirSync(dir)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => '/docs/charts/' + f.replace(/\.mdx?$/, ''));
}

test('the home page is the dbox introduction', async ({ page }) => {
  const response = await page.goto('/docs/');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('dbox');
});

test("every chart page's iframe and image links resolve", async ({ page, request }) => {
  const pages = chartPages();
  expect(pages.length).toBeGreaterThan(0);
  await routeCdn(page);
  // exact: the Example component's own links, not prose that mentions them.
  const hrefs = (name) => page.getByRole('link', { name, exact: true }).evaluateAll((els) => els.map((a) => a.href));

  for (const url of pages) {
    expect((await page.goto(url)).status(), url).toBe(200);
    const frames = await page.locator('article iframe').evaluateAll((els) => els.map((f) => f.src));
    const open = await hrefs('Open the example on its own');
    const expected = await hrefs('Expected image');
    expect(frames.length, `${url} shows an example`).toBeGreaterThan(0);
    expect(open.length, `${url}: one "Open" link per example`).toBe(frames.length);
    expect(expected.length, `${url}: one "Expected image" link per example`).toBe(frames.length);
    // Any other link into the examples, such as a data file, must resolve too.
    const others = await page.locator('article a[href*="/examples/"]').evaluateAll((els) => els.map((a) => a.href));

    for (const target of new Set([...frames, ...open, ...expected, ...others])) {
      // No redirects: a redirected example page loads chart.js from the wrong folder.
      const res = await request.get(target, { maxRedirects: 0 });
      expect(res.status(), `${url} -> ${target}`).toBe(200);
    }
  }
});
