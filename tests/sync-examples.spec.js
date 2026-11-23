const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'sync-examples.mjs');
const CHART = "// @ts-check\ndbox.chart(config).draw();\n";
const HTML = '<!doctype html>\n<script src="chart.js"></script>\n';
const block = (file, body = '') => [`{/* example: ${file} */}`, ...(body ? [body] : []), '{/* /example */}'];
const page = (name, ...lines) => ['# Demo', '', `<Example name="${name}" height={300} />`, '', ...lines, '', 'After.', ''].join('\n');
const STALE = page('demo', ...block('demo/chart.js', '```js\nold code\n```'), '', ...block('demo/index.html'));

// A site folder: docs/charts/demo.mdx holding `mdx`, and the files of the
// `demo` and `columns` examples.
function site(mdx = STALE) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-examples-'));
  fs.mkdirSync(path.join(root, 'docs', 'charts'), { recursive: true });
  for (const name of ['demo', 'columns']) {
    fs.mkdirSync(path.join(root, 'static', 'examples', name), { recursive: true });
    fs.writeFileSync(path.join(root, 'static', 'examples', name, 'chart.js'), CHART);
    fs.writeFileSync(path.join(root, 'static', 'examples', name, 'index.html'), HTML);
  }
  const file = path.join(root, 'docs', 'charts', 'demo.mdx');
  fs.writeFileSync(file, mdx);
  return { root, file };
}

function sync(root, ...args) {
  return spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
}

// Both modes refuse the page, name it and the problem, and leave it as it was.
function refuses(mdx, problem) {
  const { root, file } = site(mdx);
  for (const args of [[], ['--check']]) {
    const run = sync(root, ...args);
    expect(run.status, `sync ${args.join(' ')}`).toBe(1);
    expect(run.stdout + run.stderr).toContain(path.join('docs', 'charts', 'demo.mdx') + ': ');
    expect(run.stdout + run.stderr).toMatch(problem);
    expect(fs.readFileSync(file, 'utf8')).toBe(mdx);
  }
}

function blockOf(text, file) {
  const m = text.match(new RegExp(`\\{/\\* example: ${file.replace('.', '\\.')} \\*/\\}\\n([\\s\\S]*?)\\{/\\* /example \\*/\\}`));
  return m && m[1];
}

test('sync replaces a stale block with the file', () => {
  const { root, file } = site();
  const run = sync(root);
  expect(run.status, run.stderr).toBe(0);
  const text = fs.readFileSync(file, 'utf8');
  expect(blockOf(text, 'demo/chart.js')).toBe('```js title="chart.js"\n' + CHART + '```\n');
  expect(blockOf(text, 'demo/index.html')).toBe('```html title="index.html"\n' + HTML + '```\n');
  expect(text.startsWith('# Demo\n')).toBe(true);
  expect(text.endsWith('\nAfter.\n')).toBe(true);
});

test('--check fails on a stale block and passes on a fresh one', () => {
  const { root, file } = site();
  const stale = sync(root, '--check');
  expect(stale.status).toBe(1);
  expect(stale.stdout + stale.stderr).toContain(path.join('docs', 'charts', 'demo.mdx') + ': demo/chart.js');
  expect(fs.readFileSync(file, 'utf8'), '--check never writes').toBe(STALE);

  expect(sync(root).status).toBe(0);
  const fresh = sync(root, '--check');
  expect(fresh.status, fresh.stdout + fresh.stderr).toBe(0);
});

test('blocks naming an example that is not on the page fail', () => {
  // columns.mdx cloned for bars, its blocks left pointing at columns.
  const mdx = page('bars', ...block('columns/chart.js'), '', ...block('columns/index.html'));
  refuses(mdx, /columns\/chart\.js names an example that is not on the page/);
  refuses(mdx, /no bars\/chart\.js block/);
});

test('an example on the page without its chart.js or index.html block fails', () => {
  refuses(page('demo', ...block('demo/chart.js')), /no demo\/index\.html block/);
  // The markers deleted and the code written by hand.
  refuses(page('demo', '```js', CHART, '```'), /no demo\/chart\.js block/);
});

test('a malformed example marker fails', () => {
  const mdx = page('demo', '{/* example:demo/chart.js */}', '{/* /example */}', '', ...block('demo/chart.js'), '', ...block('demo/index.html'));
  refuses(mdx, /not a valid marker: \{\/\* example:demo\/chart\.js \*\/\}/);
});
