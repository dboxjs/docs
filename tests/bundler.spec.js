const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');

// What the npm steps on Getting started do: tests/bundler/build.sh bundles entry.js, and
// index.html loads only the bundle. The page shows those three files, so this test runs them.
// Two arguments are the test's own, for a checkout without an installed @dboxjs/core: the
// alias points the package at the vendored 0.2.2, and the outfile lands in test-results/.
// Dependencies resolve to this repo's pinned devDependencies, the versions the page installs.
test('an npm install with a bundler draws', async ({ page }) => {
  test.setTimeout(120000);
  fs.mkdirSync(path.join(root, 'test-results'), { recursive: true });
  execFileSync('sh', ['build.sh', '--alias:@dboxjs/core=../../vendor/dbox', '--outfile=../../test-results/bundle.js'], {
    cwd: path.join(root, 'tests', 'bundler'),
    env: { ...process.env, PATH: path.join(root, 'node_modules', '.bin') + path.delimiter + process.env.PATH },
    stdio: 'pipe',
  });

  // Serve only the page and the bundle: the page loads nothing else.
  const files = {
    '/': ['tests/bundler/index.html', 'text/html'],
    '/bundle.js': ['test-results/bundle.js', 'application/javascript'],
  };
  const server = http.createServer((req, res) => {
    const hit = files[req.url];
    if (!hit) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': hit[1] });
    res.end(fs.readFileSync(path.join(root, hit[0])));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const errors = [];
    const requests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', (r) => requests.push(r.url()));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await expect(page.locator('rect.bar')).toHaveCount(3);
    expect(errors).toEqual([]);
    expect(requests.filter((u) => !u.endsWith('/') && !u.endsWith('/bundle.js') && !u.endsWith('/favicon.ico'))).toEqual([]);
  } finally {
    server.close();
  }
});
