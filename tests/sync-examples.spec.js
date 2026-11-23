const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'sync-examples.mjs');
const CHART = "// @ts-check\ndbox.chart(config).draw();\n";
const STALE = ['# Demo', '', '{/* example: demo/chart.js */}', '```js', 'old code', '```', '{/* /example */}', '', 'After.', ''].join('\n');

// A docs folder with one .mdx holding a stale block, and the file it shows.
function site() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-examples-'));
  fs.mkdirSync(path.join(root, 'docs', 'charts'), { recursive: true });
  fs.mkdirSync(path.join(root, 'static', 'examples', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'static', 'examples', 'demo', 'chart.js'), CHART);
  const mdx = path.join(root, 'docs', 'charts', 'demo.mdx');
  fs.writeFileSync(mdx, STALE);
  return { root, mdx };
}

function sync(root, ...args) {
  return spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
}

function block(text) {
  const m = text.match(/\{\/\* example: demo\/chart\.js \*\/\}\n([\s\S]*?)\{\/\* \/example \*\/\}/);
  return m && m[1];
}

test('sync replaces a stale block with the file', () => {
  const { root, mdx } = site();
  const run = sync(root);
  expect(run.status, run.stderr).toBe(0);
  const text = fs.readFileSync(mdx, 'utf8');
  expect(block(text)).toBe('```js title="chart.js"\n' + CHART + '```\n');
  expect(text.startsWith('# Demo\n')).toBe(true);
  expect(text.endsWith('\nAfter.\n')).toBe(true);
});

test('--check fails on a stale block and passes on a fresh one', () => {
  const { root, mdx } = site();
  const stale = sync(root, '--check');
  expect(stale.status).toBe(1);
  expect(stale.stdout + stale.stderr).toContain(path.join('docs', 'charts', 'demo.mdx') + ': demo/chart.js');
  expect(fs.readFileSync(mdx, 'utf8'), '--check never writes').toBe(STALE);

  expect(sync(root).status).toBe(0);
  const fresh = sync(root, '--check');
  expect(fresh.status, fresh.stdout + fresh.stderr).toBe(0);
});
