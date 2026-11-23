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
