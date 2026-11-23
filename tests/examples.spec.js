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
  const { name, marks, min } = example;

  test(`${name} draws with no errors`, async ({ page }) => {
    const errors = await open(page, example);
    expect(errors).toEqual([]);
    expect(await page.locator('#chart ' + marks).count()).toBeGreaterThanOrEqual(min);
    // A wrong column can draw every mark in one place: count the places too.
    const boxes = await page.locator('#chart ' + marks).evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round).join(',');
      })
    );
    expect(new Set(boxes).size, `${marks} in distinct places`).toBeGreaterThanOrEqual(min);
  });

  test(`${name} looks like expected.png`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'one screenshot, at the desktop size');
    test.skip(process.platform !== 'linux', 'screenshots are recorded in the Playwright Linux image');
    await open(page, example);
    // The body, not the viewport: the image is the example and nothing below it.
    await expect(page.locator('body')).toHaveScreenshot([name, 'expected.png'], { maxDiffPixelRatio: 0.01 });
  });
}
