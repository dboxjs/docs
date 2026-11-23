const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { EXAMPLES } = require('./examples.table');

const root = path.join(__dirname, '..');
const build = path.join(root, 'build');
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

// The text between the markers, markers included.
function rulesBlock(text) {
  const m = text.match(/<!-- rules:start -->[\s\S]*?<!-- rules:end -->/);
  expect(m, 'rules markers').not.toBeNull();
  return m[0];
}

// Every doc route in the build: each html page that carries a docs-doc-id-* class
// (Docusaurus puts it on the doc page's wrapper), which leaves out the category
// index pages, 404 and the like.
// /docs/ and /docs/index are the same page.
const normalize = (r) => r.replace(/\/index$/, '').replace(/\/$/, '') || '/docs';

function builtDocRoutes() {
  const routes = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['assets', 'examples', 'img'].includes(entry.name) && dir === build) continue;
        walk(full);
      } else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        if (!/class="[^"]*\bdocs-doc-id-/.test(html)) continue;
        let rel = path.relative(build, full).split(path.sep).join('/').replace(/\.html$/, '');
        rel = rel.replace(/(^|\/)index$/, '');
        routes.push('/docs/' + rel);
      }
    }
  })(build);
  return routes.map(normalize);
}

test('llms.txt lists every page and carries the basics inline', async ({ request }) => {
  const res = await request.get('/docs/llms.txt');
  expect(res.status()).toBe(200);
  const text = await res.text();

  // A link per built doc route, compared by path: the site url is not the test server.
  const linked = new Set(
    [...text.matchAll(/\]\((\S+?)\)/g)].map((m) => normalize(new URL(m[1], 'https://dboxjs.github.io').pathname.replace(/\.md$/, '')))
  );
  const routes = builtDocRoutes();
  expect(routes.length, 'doc routes found in build/').toBeGreaterThan(20);
  expect(routes).toContain('/docs/rules-for-code');
  expect(routes).toContain('/docs/reference/interfaces/Chart');
  for (const r of routes) expect(linked, `llms.txt links ${r}`).toContain(r);

  // Every rule line between the markers: evidence comments are left out, and a
  // rule's continuation lines are part of it.
  const block = rulesBlock(read('docs', 'rules-for-code.md'));
  const rules = block
    .replace(/<!-- evidence:[\s\S]*?-->/g, '')
    .split('\n')
    .filter((l) => l.trim() && !/<!-- rules:(start|end) -->/.test(l));
  expect(rules.length).toBe(8);
  const flat = collapse(text);
  for (const rule of rules) expect(flat, rule).toContain(collapse(rule));
  expect(text).not.toContain('<!-- evidence');

  // The five globals and dbox, at the pinned URLs.
  const html = read('static', 'examples', 'columns', 'index.html');
  const urls = [...html.matchAll(/<script src="(https:[^"]+)"/g)].map((m) => m[1]);
  expect(urls.length).toBe(6);
  for (const u of urls) expect(text, u).toContain(u);
});

test('llms-full.txt carries every example\'s code', async ({ request }) => {
  const res = await request.get('/docs/llms-full.txt');
  expect(res.status()).toBe(200);
  const full = collapse(await res.text());
  for (const { name } of EXAMPLES) {
    const code = collapse(read('static', 'examples', name, 'chart.js'));
    expect(full.includes(code), `llms-full.txt has ${name}/chart.js`).toBe(true);
  }
});

test('each page has a raw markdown twin', async ({ request }) => {
  const res = await request.get('/docs/charts/columns.md');
  expect(res.status()).toBe(200);
  const text = collapse(await res.text());
  expect(text).toContain(collapse(read('static', 'examples', 'columns', 'chart.js')));
  expect(text).not.toMatch(/^import /m);
});

test('AGENTS.md and the rules page hold the same rules', () => {
  expect(rulesBlock(read('AGENTS.md'))).toBe(rulesBlock(read('docs', 'rules-for-code.md')));
});

// The weekly run sets DBOX_CORE_DIR to a core checkout.
test('core\'s AGENTS.md holds the same rules', () => {
  test.skip(!process.env.DBOX_CORE_DIR, 'DBOX_CORE_DIR is not set');
  const core = fs.readFileSync(path.join(process.env.DBOX_CORE_DIR, 'AGENTS.md'), 'utf8');
  expect(rulesBlock(core)).toBe(rulesBlock(read('docs', 'rules-for-code.md')));
});
