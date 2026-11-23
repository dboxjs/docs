const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');

// What an npm install with a bundler does: esbuild resolves @dboxjs/core and the
// packages its UMD header requires (d3, d3-tip, lodash, leaflet, topojson) from
// node_modules. The first alias stands in for the install, pointing at the vendored 0.2.2.
// The second is what a real project needs: dbox require()s d3, and esbuild then takes
// d3's node build (main), which pulls in Node-only modules; d3/build/d3.js is the browser build.
test('an npm install with a bundler draws', async ({ page }) => {
  test.setTimeout(120000);
  fs.mkdirSync(path.join(root, 'test-results'), { recursive: true });
  execFileSync(
    path.join(root, 'node_modules', '.bin', 'esbuild'),
    ['tests/bundler/entry.js', '--bundle', '--format=iife', '--alias:@dboxjs/core=./vendor/dbox', '--alias:d3=d3/build/d3.js', '--outfile=test-results/bundle.js'],
    { cwd: root, stdio: 'pipe' }
  );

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
