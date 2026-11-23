const { test, expect } = require('@playwright/test');
const { routeCdn } = require('./cdn');

const core = (v) => `<script src="https://cdn.jsdelivr.net/npm/@dboxjs/core@${v}/dist/dbox.min.js"></script>`;

test('a dbox version other than the pin is refused and recorded', async ({ page }) => {
  const { errors } = await routeCdn(page);
  await page.route('http://example.test/', (r) =>
    r.fulfill({ contentType: 'text/html', body: `<!doctype html>${core('0.1.9')}` })
  );
  await page.goto('http://example.test/');
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(/^@dboxjs\/core 0\.1\.9 is requested, the pin is https:\/\/cdn\.jsdelivr\.net\//);
});

test('the pinned dbox is served from vendor', async ({ page }) => {
  const { readPin } = await import('../scripts/pin.mjs');
  const { errors } = await routeCdn(page);
  await page.route('http://example.test/', (r) =>
    r.fulfill({ contentType: 'text/html', body: `<!doctype html>${core(readPin().version)}` })
  );
  await page.goto('http://example.test/');
  expect(await page.evaluate(() => typeof window.dbox)).toBe('object');
  expect(errors).toEqual([]);
});
