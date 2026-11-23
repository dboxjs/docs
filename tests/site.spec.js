const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { routeCdn } = require('./cdn');
const { EXAMPLES } = require('./examples.table');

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

test("every chart page shows its example's chart.js, exactly", async ({ page }) => {
  await routeCdn(page);
  for (const url of chartPages()) {
    await page.goto(url);
    const names = await page.locator('article iframe').evaluateAll((els) =>
      els.map((f) => (new URL(f.src).pathname.match(/\/examples\/([^/]+)\/index\.html$/) || [])[1])
    );
    expect(names.length, `${url} shows an example`).toBeGreaterThan(0);
    // The code blocks titled chart.js, in page order, one per example.
    const blocks = page.locator('.theme-code-block').filter({
      has: page.locator('[class*="codeBlockTitle"]', { hasText: /^chart\.js$/ }),
    });
    expect(await blocks.count(), `${url}: one chart.js block per example`).toBe(names.length);

    for (const [i, name] of names.entries()) {
      expect(name, `${url}: iframe ${i} is not an example page`).toBeTruthy();
      // Each line is a .token-line ending in <br>, so innerText would double the newlines.
      const shown = await blocks.nth(i).locator('.token-line').evaluateAll((lines) => lines.map((l) => l.textContent).join('\n'));
      const file = fs.readFileSync(path.join(__dirname, '..', 'static', 'examples', name, 'chart.js'), 'utf8');
      expect(shown, `${url} shows static/examples/${name}/chart.js`).toBe(file.replace(/\n$/, ''));
    }
  }
});

test("every chart page's iframes are as tall as their example, with nothing to scroll", async ({ page }) => {
  await routeCdn(page);
  for (const url of chartPages()) {
    await page.goto(url);
    const iframes = page.locator('article iframe');
    const count = await iframes.count();
    expect(count, `${url} shows an example`).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const frame = iframes.nth(i);
      const name = (new URL(await frame.getAttribute('src'), 'http://x').pathname.match(/\/examples\/([^/]+)\/index\.html$/) || [])[1];
      const row = EXAMPLES.find((e) => e.name === name);
      expect(row, `${url}: ${name} has a row in tests/examples.table.js`).toBeTruthy();

      // The height prop on the page is the row's height.
      expect(await frame.evaluate((el) => el.getBoundingClientRect().height), `${url}: ${name} iframe height`).toBe(row.height);

      // Once the chart has drawn, the framed document fits its iframe.
      const doc = await (await frame.elementHandle()).contentFrame();
      // No catch: a chart that never draws fails here, not by passing the checks below.
      await doc.waitForFunction(([selector, n]) => document.querySelectorAll('#chart ' + selector).length >= n, [row.marks, row.min], { timeout: 15000 });
      await page.waitForTimeout(700);
      const { scrollHeight, clientHeight } = await doc.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
      }));
      expect(scrollHeight, `${url}: ${name} scrolls inside its iframe`).toBeLessThanOrEqual(clientHeight);

      // Nothing in the chart sticks out past the right edge of the frame (1 px for rounding).
      const wide = await doc.evaluate(() => {
        const limit = window.innerWidth + 1;
        return Array.from(document.querySelectorAll('#chart text, #chart rect, #chart path, #chart .leaflet-container'))
          // Leaflet clips its shapes to its own container, so the container is what is checked there.
          .filter((el) => !el.closest('.leaflet-container') || el.classList.contains('leaflet-container'))
          .filter((el) => el.getBoundingClientRect().right > limit)
          .map((el) => `${el.tagName} ${(el.textContent || '').slice(0, 20)} right=${Math.round(el.getBoundingClientRect().right)} of ${window.innerWidth}`);
      });
      expect(wide, `${url}: ${name} is clipped at the right edge of its iframe`).toEqual([]);
    }
  }
});
