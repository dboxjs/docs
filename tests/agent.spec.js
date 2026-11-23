// The agent test (Task B14): opens the pages that fresh subagents wrote from the
// docs alone and checks that each one draws. Runs only with AGENT_TEST=1, because
// agent-test/out/ is filled by hand (the controller dispatches the agents).
//
//   AGENT_TEST=1 AGENT_ROUND=round1 npx playwright test tests/agent.spec.js --project=desktop
//
// Each agent-test/out/<round>/<n>/ is served over HTTP on its own port, 3239 + n (data files
// load by fetch, so not file://) and index.html is opened with routeCdn: the
// pinned jsDelivr URLs are answered from local files and anything else is
// aborted and recorded. Expected, per page:
//   - no page errors, no console errors;
//   - no request outside the pinned jsDelivr URLs and the page's own server,
//     and none of the page's own files missing;
//   - the chart type's marks at at least the CSV's data rows (counted below).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { routeCdn } = require('./cdn');

const root = path.join(__dirname, '..');
const ROUND = process.env.AGENT_ROUND || 'round1';
const PORT = 3240; // each page gets its own port, 3240 + n - 1, so workers never share one

// n -> the CSV and the chart type its page must draw.
const CASES = [
  { n: 1, csv: 'rainfall.csv', type: 'timeline' },
  { n: 2, csv: 'prices.csv', type: 'bars' },
  { n: 3, csv: 'countries.csv', type: 'scatter' },
];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.csv': 'text/csv', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve(dir, port) {
  const server = http.createServer((req, res) => {
    const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(dir) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

// Data rows of a CSV: non-empty lines after the header.
const rowsOf = (csv) => fs.readFileSync(path.join(root, 'agent-test', 'data', csv), 'utf8').split('\n').filter((l) => l.trim()).length - 1;

// How each chart type is counted. dbox draws:
//   bars:    one svg rect.bar per row (legend swatches are plain rects, not .bar);
//   scatter: one circle with a scatter-* class per row;
//   timeline: one circle.dot per point of every series. A page that turns dots
//     off still draws one path per series, so the test takes the larger of the
//     dots and the points in the longest path (coordinates in its d attribute);
//     either one covering the rows counts, and one series is enough, since the
//     CSV is a single series.
const COUNTERS = {
  bars: () => document.querySelectorAll('svg rect.bar').length,
  scatter: () => document.querySelectorAll('svg circle[class^="scatter-"]').length,
  timeline: () => {
    const dots = document.querySelectorAll('svg circle.dot').length;
    const points = Math.max(0, ...[...document.querySelectorAll('svg path')].map((p) => (p.getAttribute('d') || '').split(/[ML]/).filter((s) => /\d/.test(s)).length));
    return Math.max(dots, points);
  },
};

for (const { n, csv, type } of CASES) {
  test(`${ROUND}/${n}: ${type} of ${csv} draws`, async ({ page }, testInfo) => {
    test.skip(!process.env.AGENT_TEST, 'set AGENT_TEST=1 to run the agent test; it needs agent-test/out/<round>/<n>/ written by the agents');
    test.skip(testInfo.project.name !== 'desktop', 'one run, in the desktop project');

    const dir = path.join(root, 'agent-test', 'out', ROUND, String(n));
    expect(fs.existsSync(path.join(dir, 'index.html')), `${dir}/index.html exists`).toBe(true);

    const port = PORT + n - 1;
    const server = await serve(dir, port);
    try {
      const { errors } = await routeCdn(page);
      page.on('pageerror', (err) => errors.push('page error: ' + err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push('console error: ' + msg.text());
      });
      page.on('request', (req) => {
        const u = new URL(req.url());
        const own = u.origin === `http://127.0.0.1:${port}`;
        if (!own && u.hostname !== 'cdn.jsdelivr.net' && u.protocol.startsWith('http')) errors.push('request outside jsDelivr and the page\'s own server: ' + req.url());
      });
      page.on('response', (res) => {
        if (res.url().startsWith(`http://127.0.0.1:${port}`) && res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
      });

      await page.goto(`http://127.0.0.1:${port}/index.html`);
      const rows = rowsOf(csv);
      await page.waitForFunction(`(${COUNTERS[type]})() >= ${rows}`, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(700);

      const marks = await page.evaluate(COUNTERS[type]);
      expect(errors, 'errors and off-site requests').toEqual([]);
      expect(marks, `${type} marks for ${rows} rows of ${csv}`).toBeGreaterThanOrEqual(rows);
    } finally {
      server.close();
    }
  });
}
