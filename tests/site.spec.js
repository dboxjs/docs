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
  // Built from package.json and the pin, so a bump that leaves the page stale goes red.
  const dev = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).devDependencies;
  const dboxVersion = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dbox.pin.json'), 'utf8')).version;
  const at = (names) => names.map((n) => `${n}@${dev[n]}`).join(' ');
  await expect(article.getByText(`npm install @dboxjs/core@${dboxVersion} ${at(['d3', 'd3-tip', 'lodash', 'topojson', 'leaflet'])}`)).toBeVisible();
  await expect(article.getByText(`npm install -D ${at(['esbuild'])}`)).toBeVisible();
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

// ---------------------------------------------------------------------------
// Task B11: packages that are not maintained, and the 0.1.9 stand-in.
// ---------------------------------------------------------------------------

// Every built doc page: the html files under build/ that carry a docs-doc-id-* class,
// as { route, html }. Examples, assets and images are skipped.
function builtDocPages() {
  const build = path.join(__dirname, '..', 'build');
  const pages = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['assets', 'examples', 'img'].includes(entry.name) && dir === build) continue;
        walk(full);
      } else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        if (!/class="[^"]*\bdocs-doc-id-/.test(html)) continue;
        const rel = path.relative(build, full).split(path.sep).join('/').replace(/\.html$/, '').replace(/(^|\/)index$/, '');
        pages.push({ route: '/docs/' + rel, html });
      }
    }
  })(build);
  return pages;
}

// The text of every <code> element (code blocks and inline code), tags and entities removed.
function codeTexts(html) {
  const decode = (s) => s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  return [...html.matchAll(/<code\b[^>]*>([\s\S]*?)<\/code>/g)].map((m) => decode(m[1].replace(/<[^>]*>/g, '')));
}

const STAND_IN = /window\.require\s*=(?!=)/;

test('the not-maintained page names every package and no chart page uses one', async ({ page }, testInfo) => {
  expect((await page.goto('/docs/not-maintained')).status()).toBe(200);
  // One list item per package, the name in code, so "area" is not found inside "stacked-area".
  const names = await page.locator('article li code').allTextContents();
  for (const pkg of ['treemap', 'radar', 'distro', 'map', 'area', 'stacked-area', 'cli', 'layer-scaffold']) {
    expect(names, `the page lists ${pkg}`).toContain(pkg);
  }

  // The file check reads files only: once is enough.
  if (testInfo.project.name !== 'desktop') return;
  const examples = path.join(__dirname, '..', 'static', 'examples');
  const dirs = fs.readdirSync(examples, { withFileTypes: true }).filter((d) => d.isDirectory());
  let checked = 0;
  for (const d of dirs) {
    const file = path.join(examples, d.name, 'chart.js');
    if (!fs.existsSync(file)) continue;
    checked++;
    expect(fs.readFileSync(file, 'utf8'), `${d.name}/chart.js`).not.toMatch(/\bdbox\.(radar|distro|treemap|map)\b/);
  }
  expect(checked, 'example chart.js files were checked').toBeGreaterThan(10);
});

test('no page teaches a window.require stand-in', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'file-only test: runs in the desktop project');
  const MIGRATION = '/docs/migrating-from-0-1-9';
  const pages = builtDocPages();
  expect(pages.length, 'doc pages found in build/').toBeGreaterThan(20);
  expect(pages.map((p) => p.route), 'the migration page is built').toContain(MIGRATION);

  // Every page but the migration page: no stand-in in any code, block or inline.
  for (const { route, html } of pages.filter((p) => p.route !== MIGRATION)) {
    const hits = codeTexts(html).filter((t) => STAND_IN.test(t));
    expect(hits, `${route} shows window.require = in code`).toEqual([]);
  }

  // The migration page shows it only in a fenced block that its source marks, directly
  // above the fence, with the HTML comment below (the page is .md, so CommonMark). A marker
  // with no stand-in under it fails too, so the marker is not decoration.
  const src = fs.readFileSync(path.join(__dirname, '..', 'docs', 'migrating-from-0.1.9.md'), 'utf8');
  const MARK = '<!-- migration: remove -->';
  const lines = src.split('\n');
  let fenced = 0;
  let marked = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!/^```/.test(lines[i])) continue;
    const end = lines.findIndex((l, j) => j > i && /^```\s*$/.test(l));
    expect(end, `an unclosed code fence at line ${i + 1}`).toBeGreaterThan(i);
    const body = lines.slice(i + 1, end).join('\n');
    if (STAND_IN.test(body)) {
      fenced++;
      let k = i - 1;
      while (k >= 0 && lines[k].trim() === '') k--;
      expect(lines[k], `the window.require block at line ${i + 1} follows the remove marker`).toBe(MARK);
    }
    i = end;
  }
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] !== MARK) continue;
    marked++;
    let k = i + 1;
    while (k < lines.length && lines[k].trim() === '') k++;
    expect(lines[k], `the marker at line ${i + 1} sits directly above a code fence`).toMatch(/^```/);
    const end = lines.findIndex((l, j) => j > k && /^```\s*$/.test(l));
    expect(STAND_IN.test(lines.slice(k + 1, end).join('\n')), `the marker at line ${i + 1} marks a window.require block`).toBe(true);
  }
  expect(fenced, 'the migration page shows the stand-in to remove').toBeGreaterThan(0);
  expect(marked).toBe(fenced);

  // The built page shows exactly those blocks and nothing else with a stand-in.
  const built = pages.find((p) => p.route === MIGRATION);
  expect(codeTexts(built.html).filter((t) => STAND_IN.test(t)).length, 'built migration page: blocks with a stand-in').toBe(fenced);

  // The checks can fail.
  expect(STAND_IN.test('window.require = function () {}')).toBe(true);
  expect(STAND_IN.test('if (window.require === undefined) {}')).toBe(false);
});

// ---------------------------------------------------------------------------
// Task B12: look and search.
// ---------------------------------------------------------------------------

// Colours, WCAG 2.x. Parses "rgb(...)", "rgba(...)" and "color(srgb r g b / a)" into [r, g, b, a].
function parse(css) {
  const n = css.match(/[\d.]+(?:e-?\d+)?/g).map(Number);
  if (css.startsWith('color(')) return [n[0] * 255, n[1] * 255, n[2] * 255, n.length > 3 ? n[3] : 1];
  return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
}
// Composites translucent colours, topmost first, over an opaque base: returns [r, g, b].
function flatten(layers, base) {
  return layers.map(parse).reduceRight((under, [r, g, b, a]) => [r, g, b].map((c, i) => c * a + under[i] * (1 - a)), parse(base).slice(0, 3));
}
function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Puts the site in a colour mode by its own toggle, with the browser's preference set
// to the opposite so a site that only followed the preference would fail. On a phone the
// toggle sits in the menu drawer, which is closed again afterwards.
async function siteMode(page, mode) {
  await page.emulateMedia({ colorScheme: mode === 'dark' ? 'light' : 'dark' });
  const html = page.locator('html');
  const toggle = page.getByRole('button', { name: /switch between dark and light mode/i });
  const menu = page.getByRole('button', { name: /toggle navigation bar/i });
  const inDrawer = await menu.isVisible();
  for (let i = 0; i < 3 && (await html.getAttribute('data-theme')) !== mode; i++) {
    if (inDrawer) await menu.click();
    // Disabled until the page has hydrated.
    await expect(toggle).toBeEnabled();
    await toggle.click();
    if (inDrawer) await page.getByRole('button', { name: /close navigation bar/i }).click();
  }
  await expect(html).toHaveAttribute('data-theme', mode);
}

for (const mode of ['light', 'dark']) {
  test(`links are readable in ${mode} mode`, async ({ page }) => {
    await page.goto('/docs/getting-started');
    await siteMode(page, mode);
    const links = page.locator('article p a[href]:not(.hash-link)');
    expect(await links.count(), 'the page has prose links').toBeGreaterThan(0);
    // Every prose link on the page, not just the first. Links fade their colour in, so poll
    // until the colours have settled.
    await expect(async () => {
      // Each link's own colour and every background from the link up to the root.
      const seen = await links.evaluateAll((els) => els.map((a) => {
        const bgs = [];
        for (let n = a; n; n = n.parentElement) bgs.push(getComputedStyle(n).backgroundColor);
        return { text: a.textContent.slice(0, 30), color: getComputedStyle(a).color, bgs };
      }));
      // Below every layer is the browser canvas: white, or the dark mode's page colour.
      const canvas = mode === 'dark' ? 'rgb(26, 26, 25)' : 'rgb(255, 255, 255)';
      for (const l of seen) {
        const bg = flatten(l.bgs, canvas);
        const fg = flatten([l.color], bg.map(Math.round).reduce((x, v) => `${x}${x ? ',' : 'rgb('}${v}`, '') + ')');
        expect(contrast(fg, bg), `${mode}: link "${l.text}" ${l.color} on rgb(${bg.map(Math.round)})`).toBeGreaterThanOrEqual(4.5);
      }
    }).toPass({ timeout: 5000 });
  });
}

test("the example follows the site's colour mode", async ({ page }) => {
  await routeCdn(page);
  await page.goto('/docs/charts/columns');
  const bodyLuminance = async () => {
    const doc = await (await page.locator('article iframe').first().elementHandle()).contentFrame();
    await doc.waitForFunction(() => document.querySelectorAll('#chart rect').length > 3, null, { timeout: 15000 });
    return luminance(flatten([await doc.evaluate(() => getComputedStyle(document.body).backgroundColor)], 'rgb(255, 255, 255)'));
  };
  await siteMode(page, 'light');
  await expect.poll(bodyLuminance, { message: 'light mode: the iframe body is light' }).toBeGreaterThan(0.8);
  await siteMode(page, 'dark');
  await expect.poll(bodyLuminance, { message: 'dark mode: the iframe body is dark' }).toBeLessThan(0.2);
});

// The dark-pages guide shows a page that declares no color-scheme, so its tooltip must be
// the white card the guide describes, even when the site is dark.
test('guide-dark shows a white tooltip when the site is dark', async ({ page }) => {
  await routeCdn(page);
  await page.goto('/docs/guides/dark-pages');
  await siteMode(page, 'dark');
  const frame = await (await page.locator('article iframe').first().elementHandle()).contentFrame();
  await frame.waitForSelector('#chart rect.bar');
  await frame.locator('#chart rect.bar').nth(7).hover();
  const bg = () => frame.evaluate(() => {
    const shown = Array.from(document.querySelectorAll('.d3-tip')).filter((t) => getComputedStyle(t).opacity === '1').pop();
    return shown ? getComputedStyle(shown).backgroundColor : '';
  });
  await expect.poll(bg, 'a tooltip is shown, with a white background').toBe('rgb(255, 255, 255)');
});

test('the test server answers a malformed URL with 400 and keeps serving', async ({ request }) => {
  const bad = await request.get('/docs/%E0%A4%A');
  expect(bad.status()).toBe(400);
  expect((await request.get('/docs/')).status(), 'the server is still up').toBe(200);
});

test('search finds a chart page', async ({ page }) => {
  // The build wrote the index the search reads.
  const build = path.join(__dirname, '..', 'build');
  expect(fs.readdirSync(build).filter((f) => /^search-index.*\.json$/.test(f)).length, 'search-index*.json in build/').toBeGreaterThan(0);
  await page.goto('/docs/');
  // On a phone the search is a button beside the menu; on desktop it is a box. Both open the same field.
  const box = page.getByPlaceholder('Search', { exact: false }).first();
  if (!(await box.isVisible())) await page.getByRole('button', { name: /^search/i }).first().click();
  await box.fill('heatmap');
  // The results are options, not anchors: choosing one navigates. The chart page's own
  // result is the one titled exactly "Heatmap" (the reference's is "Interface: Heatmap").
  const result = page.getByRole('option').filter({ has: page.locator('[class*=hitTitle]', { hasText: /^Heatmap$/ }) });
  await expect(result, 'a result titled Heatmap').toHaveCount(1, { timeout: 15000 });
  await result.click();
  await expect(page).toHaveURL(/\/docs\/charts\/heatmap(#.*)?$/);
});


test('every token in a code block is readable in both modes', async ({ page }) => {
  await page.goto('/docs/getting-started');
  for (const mode of ['light', 'dark']) {
    await siteMode(page, mode);
    await expect(async () => {
      // Every span in every code block (js, html, shell), with its colour and the block's
      // own background, plus each block's plain text colour.
      const blocks = await page.locator('article pre').evaluateAll((pres) => pres.map((pre) => ({
        bg: getComputedStyle(pre).backgroundColor,
        plain: getComputedStyle(pre).color,
        tokens: Array.from(pre.querySelectorAll('span')).filter((sp) => sp.textContent.trim()).map((sp) => ({ text: sp.textContent.trim().slice(0, 24), color: getComputedStyle(sp).color })),
      })));
      expect(blocks.length, 'code blocks on the page').toBeGreaterThan(3);
      let tokens = 0;
      for (const b of blocks) {
        const bg = flatten([b.bg], mode === 'dark' ? 'rgb(26, 26, 25)' : 'rgb(255, 255, 255)');
        for (const t of [{ text: '(plain text)', color: b.plain }, ...b.tokens]) {
          tokens++;
          expect(contrast(flatten([t.color], `rgb(${bg.map(Math.round)})`), bg), `${mode}: "${t.text}" ${t.color} on rgb(${bg.map(Math.round)})`).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(tokens, 'tokens measured').toBeGreaterThan(30);
    }).toPass({ timeout: 5000 });
  }
});
