const { test, expect } = require('@playwright/test');

test('the home page is the dbox introduction', async ({ page }) => {
  const response = await page.goto('/docs/');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('dbox');
});
