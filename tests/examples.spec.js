const { test, expect } = require('@playwright/test');
const { routeCdn } = require('./cdn');
const { EXAMPLES } = require('./examples.table');

// Opens an example on its own and waits until it has drawn: at least `min` of
// `marks` in #chart, or 15 s, then 700 ms for transitions. Returns the errors:
// off-site requests routeCdn refused, page errors and console errors.
async function open(page, { name, marks, min }) {
  const { errors } = await routeCdn(page);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(`/docs/examples/${name}/index.html`);
  await page
    .waitForFunction(
      ([selector, n]) => document.querySelectorAll('#chart ' + selector).length >= n,
      [marks, min],
      { timeout: 15000 }
    )
    .catch(() => {});
  await page.waitForTimeout(700);
  return errors;
}

for (const example of EXAMPLES) {
  const { name, marks, min, spread, spreadMin } = example;

  test(`${name} draws with no errors`, async ({ page }) => {
    // A row that forgets spread must fail here, not skip the check below.
    expect(['x', 'y', 'xy', null], `${name}: spread`).toContain(spread);
    if (spread !== null) expect(spreadMin, `${name}: spreadMin`).toBeGreaterThan(0);

    const errors = await open(page, example);
    expect(errors).toEqual([]);
    expect(await page.locator('#chart ' + marks).count()).toBeGreaterThanOrEqual(min);
    if (spread === null) return;

    // A wrong column can draw the right number of marks all in one slot, so
    // count the distinct rounded centres along the axis the marks spread on.
    const centres = await page.locator('#chart ' + marks).evaluateAll(
      (els, axis) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          const x = Math.round(r.x + r.width / 2);
          const y = Math.round(r.y + r.height / 2);
          return axis === 'x' ? `${x}` : axis === 'y' ? `${y}` : `${x},${y}`;
        }),
      spread
    );
    expect(new Set(centres).size, `${marks}: distinct centres along ${spread}`).toBeGreaterThanOrEqual(spreadMin);
  });

  test(`${name} looks like expected.png`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'one screenshot, at the desktop size');
    test.skip(process.platform !== 'linux', 'screenshots are recorded in the Playwright Linux image');
    await open(page, example);
    // The body, not the viewport: the image is the example and nothing below it.
    await expect(page.locator('body')).toHaveScreenshot([name, 'expected.png'], { maxDiffPixelRatio: 0.01 });
  });
}

// Reads a computed colour (rgb(), rgba() or color(srgb …), as Chrome reports
// colour-mix results) as [r, g, b, a] with r, g, b in 0-255.
function parseColour(text) {
  const nums = text.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
  if (text.startsWith('color(srgb')) return [nums[0] * 255, nums[1] * 255, nums[2] * 255, nums.length > 3 ? nums[3] : 1];
  return [nums[0], nums[1], nums[2], nums.length > 3 ? nums[3] : 1];
}

test('guide-theming uses the variables', async ({ page }) => {
  const row = EXAMPLES.find((e) => e.name === 'guide-theming');
  await open(page, row);
  // Each variable the example sets on #chart, as the rgb() string a computed stroke or fill would show,
  // and the elements of #chart that paint with it. A variable dbox never reads would match nothing.
  const used = await page.evaluate(() => {
    const chart = document.getElementById('chart');
    const probe = document.createElement('span');
    document.body.appendChild(probe);
    const rgb = (value) => {
      probe.style.color = value.trim();
      return getComputedStyle(probe).color;
    };
    const painted = new Map();
    for (const el of chart.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      for (const colour of [cs.stroke, cs.fill, cs.color]) painted.set(colour, (painted.get(colour) || 0) + 1);
    }
    const out = {};
    for (const name of ['--dbox-axis', '--dbox-grid', '--dbox-text', '--dbox-text-secondary', '--dbox-text-muted', '--dbox-surface']) {
      const value = getComputedStyle(chart).getPropertyValue(name);
      out[name] = { value: value.trim(), elements: value.trim() ? painted.get(rgb(value)) || 0 : -1 };
    }
    return out;
  });
  for (const [name, { value, elements }] of Object.entries(used)) {
    expect(value, `${name} is set on #chart`).not.toBe('');
    expect(elements, `${name} (${value}) matches the stroke or fill of an element in #chart`).toBeGreaterThan(0);
  }

  // The tooltip is a child of body, outside #chart, so its three variables are set on :root.
  await page.locator('#chart g.division rect').first().hover();
  await page.waitForTimeout(400);
  const tip = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement('span');
    document.body.appendChild(probe);
    const rgb = (name) => {
      probe.style.color = root.getPropertyValue(name).trim();
      return getComputedStyle(probe).color;
    };
    const shown = Array.from(document.querySelectorAll('.d3-tip')).filter((t) => getComputedStyle(t).opacity === '1').pop();
    const cs = shown && getComputedStyle(shown);
    return {
      shown: !!shown,
      want: { bg: rgb('--dbox-tooltip-bg'), text: rgb('--dbox-tooltip-text'), border: rgb('--dbox-tooltip-border') },
      got: cs && { bg: cs.backgroundColor, text: cs.color, border: cs.borderTopColor },
    };
  });
  expect(tip.shown, 'hovering a segment shows a tooltip').toBe(true);
  expect(tip.got, 'the tooltip follows --dbox-tooltip-bg, -text and -border').toEqual(tip.want);
});

test('guide-dark has readable text', async ({ page }) => {
  await open(page, EXAMPLES.find((e) => e.name === 'guide-dark'));
  const { bg, ticks, text } = await page.evaluate(() => {
    const read = (el, prop) => getComputedStyle(el)[prop];
    return {
      bg: read(document.body, 'backgroundColor'),
      text: read(document.body, 'color'),
      ticks: Array.from(document.querySelectorAll('#chart .axis .tick text')).map((t) => read(t, 'fill')),
    };
  });
  // The page is dark: this example's whole point.
  const back = parseColour(bg);
  expect(back[0] + back[1] + back[2], `body background ${bg} is dark`).toBeLessThan(150);
  expect(ticks.length, 'the axes draw tick labels').toBeGreaterThan(10);
  const lum = ([r, g, b]) => {
    const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratios = ticks.map((t) => {
    const [r, g, b, a] = parseColour(t);
    // dbox's tick colour is the page text at partial alpha: lay it over the page.
    const over = [r, g, b].map((c, i) => c * a + back[i] * (1 - a));
    const [hi, lo] = [lum(over), lum(back)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  });
  expect(Math.min(...ratios), `tick text ${ticks[0]} on ${bg} (page text ${text})`).toBeGreaterThanOrEqual(4.5);
});

test('on a phone the legend sits under the plot', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'a phone-width check');
  const row = EXAMPLES.find((e) => e.name === 'stacked');
  await open(page, row);
  const m = await page.evaluate(() => {
    const top = (sel) => Math.min(...Array.from(document.querySelectorAll(sel)).map((e) => e.getBoundingClientRect().top));
    const bottom = (sel) => Math.max(...Array.from(document.querySelectorAll(sel)).map((e) => e.getBoundingClientRect().bottom));
    return {
      width: document.getElementById('chart').clientWidth,
      legendTop: top('#chart g.legendBox'),
      barsBottom: bottom('#chart g.division rect'),
      axisBottom: bottom('#chart g.x.axis'),
      svgHeight: document.querySelector('#chart svg').getBoundingClientRect().height,
    };
  });
  expect(m.width, 'the iframe is phone width').toBeLessThan(400);
  expect(m.legendTop, 'legend top is below the bars').toBeGreaterThan(m.barsBottom);
  expect(m.legendTop, 'legend top is below the x axis, labels included').toBeGreaterThanOrEqual(m.axisBottom);
  // The known limit the narrow-screens guide states: the svg grows past size.height (320 on a phone).
  expect(m.svgHeight, 'the svg is taller than the 320 px the example asks for').toBeGreaterThan(320);
});

test('guide-legends: unticking a legend entry hides its series', async ({ page }) => {
  await open(page, EXAMPLES.find((e) => e.name === 'guide-legends'));
  // White is the first series and the first colour: blue. Count its segments by fill.
  const blue = (p) => p.locator('#chart g.division rect').evaluateAll((els) => els.filter((el) => getComputedStyle(el).fill === 'rgb(42, 120, 214)').length);
  expect(await blue(page), 'White has a segment in each of 5 regions').toBe(5);
  expect(await page.locator('#chart .legend-checkbox').count(), 'a checkbox row per series').toBe(5);

  await page.locator('#chart .legend-checkbox').first().click();
  await page.waitForTimeout(700);
  expect(await blue(page), 'White has no segments once unticked').toBe(0);
  expect(await page.locator('#chart g.division rect').count(), 'the other four series stay').toBe(20);
  expect(await page.locator('#chart .legend-checkbox').count(), 'the legend still lists all five').toBe(5);

  // Ticking it again brings the series back.
  await page.locator('#chart .legend-checkbox').first().click();
  await page.waitForTimeout(700);
  expect(await blue(page), 'White is back once ticked').toBe(5);
});

test('guide-tooltips: hovering shows the default tooltip with the hovered values', async ({ page }) => {
  await open(page, EXAMPLES.find((e) => e.name === 'guide-tooltips'));
  // 1995 is the 8th column: 29,059 km2 (data.csv).
  await page.locator('#chart rect.bar').nth(7).hover();
  await page.waitForTimeout(400);
  const tip = await page.evaluate(() => {
    const shown = Array.from(document.querySelectorAll('.d3-tip')).filter((t) => getComputedStyle(t).opacity === '1').pop();
    return shown && shown.textContent;
  });
  expect(tip, 'a tooltip is shown').toBeTruthy();
  expect(tip).toContain('1995');
  expect(tip).toContain('29,059');
});

test('guide-redrawing: redrawing leaves one chart', async ({ page }) => {
  await open(page, EXAMPLES.find((e) => e.name === 'guide-redrawing'));
  const years = () => page.locator('#chart svg .x.axis .tick text').allTextContents();
  const first = await years();
  await page.locator('#next').click();
  await page.waitForTimeout(500);
  await page.locator('#next').click();
  await page.waitForTimeout(500);
  expect(await page.locator('#chart svg').count(), 'one svg after two redraws').toBe(1);
  const last = await years();
  expect(last, 'the data changed').not.toEqual(first);
  expect(last, 'the third period, 2014 to 2024').toContain('2024');
});
