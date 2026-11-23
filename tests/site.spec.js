const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { routeCdn } = require('./cdn');
const { EXAMPLES } = require('./examples.table');

// The pages that show examples: every chart page and every guide, and Getting started
// (the introduction shows none).
function chartPages() {
  return ['/docs/getting-started'].concat(['charts', 'guides'].flatMap((section) => {
    const dir = path.join(__dirname, '..', 'docs', section);
    return fs.readdirSync(dir)
      .filter((f) => /\.mdx?$/.test(f))
      .map((f) => `/docs/${section}/` + f.replace(/\.mdx?$/, ''));
  }));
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

test("every chart page's iframes are as tall as their example, with nothing to scroll", async ({ page }, testInfo) => {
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
      // Leaflet clips its shapes to its own container, so its shapes are not measured against the
      // frame; they are checked against the container below.
      const wide = await doc.evaluate(() => {
        const limit = window.innerWidth + 1;
        return Array.from(document.querySelectorAll('#chart text, #chart rect, #chart path'))
          .filter((el) => !el.closest('.leaflet-container'))
          .filter((el) => el.getBoundingClientRect().right > limit)
          .map((el) => `${el.tagName} ${(el.textContent || '').slice(0, 20)} right=${Math.round(el.getBoundingClientRect().right)} of ${window.innerWidth}`);
      });
      expect(wide, `${url}: ${name} is clipped at the right edge of its iframe`).toEqual([]);

      // A map must show all its shapes: their union box lies inside the Leaflet container
      // (shapes report their unclipped rects, so a cropped country shows up as a box
      // that sticks out), and clear of the legend that sits on the map.
      const cut = await doc.evaluate(() => {
        const shapes = Array.from(document.querySelectorAll('#chart path.leaflet-interactive')).map((el) => el.getBoundingClientRect());
        const box = document.querySelector('#chart .leaflet-container');
        if (!box) return null;
        const c = box.getBoundingClientRect();
        const u = { left: Math.min(...shapes.map((r) => r.left)), right: Math.max(...shapes.map((r) => r.right)), top: Math.min(...shapes.map((r) => r.top)), bottom: Math.max(...shapes.map((r) => r.bottom)) };
        const key = document.querySelector('#chart g.legend');
        const k = key && key.getBoundingClientRect();
        const out = [];
        if (u.left < c.left - 1) out.push(`left ${Math.round(u.left)} < ${Math.round(c.left)}`);
        if (u.right > c.right + 1) out.push(`right ${Math.round(u.right)} > ${Math.round(c.right)}`);
        if (u.top < c.top - 1) out.push(`top ${Math.round(u.top)} < ${Math.round(c.top)}`);
        if (u.bottom > c.bottom + 1) out.push(`bottom ${Math.round(u.bottom)} > ${Math.round(c.bottom)}`);
        if (k && u.right > k.left && u.bottom > k.top && u.top < k.bottom) out.push(`legend covers shapes (legend left ${Math.round(k.left)}, shapes right ${Math.round(u.right)})`);
        return out;
      });
      // On a phone the legend covers part of the Yucatan (a documented limit), so only the desktop frame is held to it.
      if (cut && testInfo.project.name === 'desktop') expect(cut, `${url}: ${name} shows its whole map`).toEqual([]);
    }
  }
});

test("getting started's npm steps are the bundler test's own files", async ({ page }) => {
  await page.goto('/docs/getting-started');
  const shown = async (title) => {
    const blocks = page.locator('.theme-code-block').filter({
      has: page.locator('[class*="codeBlockTitle"]', { hasText: new RegExp(`^${title.replace('.', '\\.')}$`) }),
    });
    // The columns example also has an index.html: the bundler's is the last one.
    const block = blocks.last();
    return block.locator('.token-line').evaluateAll((lines) => lines.map((l) => l.textContent).join('\n'));
  };
  for (const name of ['entry.js', 'index.html', 'build.sh']) {
    const file = fs.readFileSync(path.join(__dirname, 'bundler', name), 'utf8');
    expect(await shown(name), `the page shows tests/bundler/${name}`).toBe(file.replace(/\n$/, ''));
  }
  const article = page.locator('article');
  await expect(article.getByText('npm install @dboxjs/core@0.2.2 d3@4.13.0 d3-tip@0.9.1 lodash@4.17.21 topojson@2.2.0 leaflet@1.3.1')).toBeVisible();
  await expect(article.getByText('npm install -D esbuild@0.28.2')).toBeVisible();
  await expect(article.getByText('python3 -m http.server 8000').first()).toBeVisible();
});

test('the reference documents the chart and every layer', async ({ page, request }) => {
  for (const name of ['Chart', 'Bars', 'Timeline', 'Heatmap', 'Scatter', 'Spineplot', 'Leaflet']) {
    const res = await request.get(`/docs/reference/interfaces/${name}`, { maxRedirects: 0 });
    expect(res.status(), `/docs/reference/interfaces/${name}`).toBe(200);
  }
  // One reference index: /docs/reference, which is what the sidebar category links to.
  expect((await request.get('/docs/reference', { maxRedirects: 0 })).status()).toBe(200);
  expect((await request.get('/docs/category/reference', { maxRedirects: 0 })).status(), 'no second index page').toBe(404);
  await page.goto('/docs/reference');
  // On a phone the sidebar sits in a drawer behind the menu button.
  const toggle = page.getByRole('button', { name: /toggle navigation bar/i });
  if (await toggle.isVisible()) await toggle.click();
  const category = page.locator('.theme-doc-sidebar-menu').getByRole('link', { name: 'Reference', exact: true });
  expect(new URL(await category.getAttribute('href'), page.url()).pathname).toBe('/docs/reference');
  // Each layer page lists a method it declares, so an emptied page fails.
  const declared = { Timeline: 'series', Heatmap: 'colorLegend', Scatter: 'figure', Spineplot: 'category', Leaflet: 'colorLegend' };
  for (const [name, method] of Object.entries(declared)) {
    await page.goto(`/docs/reference/interfaces/${name}`);
    await expect(page.locator('article').getByRole('heading', { name: new RegExp(`^${method}\\b`) }), name).toBeVisible();
  }
  await page.goto('/docs/reference/interfaces/Chart');
  const chart = page.locator('article');
  await expect(chart.getByRole('heading', { name: /^draw\b/ })).toBeVisible();
  await expect(chart.getByRole('heading', { name: /^layer\b/ })).toBeVisible();
  await page.goto('/docs/reference/interfaces/Bars');
  await expect(page.locator('article').getByRole('heading', { name: /^stackBy\b/ })).toBeVisible();
});
