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

// The rules: lines that start a rule ("- ") between the markers, evidence comments left out.
function ruleLines(block) {
  return block
    .replace(/<!-- evidence:[\s\S]*?-->/g, '')
    .split('\n')
    .filter((l) => l.trim() && !/<!-- rules:(start|end) -->/.test(l));
}

// An MDX import statement at the start of a line, in raw (not whitespace-collapsed)
// text. Code blocks are left out: the bundler example's own imports are content.
const hasImportLine = (text) => /^import\s/m.test(text.replace(/```[\s\S]*?```/g, ''));

// These tests read files only; running them once, in the desktop project, is enough.
function fileTest(title, fn) {
  test(title, async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'file-only test: runs in the desktop project');
    await fn({ request });
  });
}

// The doc source for a built route, if it has one (the intro is /docs, slug /).
function sourceOf(route) {
  const rel = route === '/docs' ? 'intro' : route.replace(/^\/docs\//, '');
  for (const ext of ['.mdx', '.md']) {
    const f = path.join(root, 'docs', rel + ext);
    if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  }
  return null;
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

const SITE = 'https://dboxjs.github.io/docs/';

fileTest('llms.txt lists every page and carries the basics inline', async ({ request }) => {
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

  // Every rule line between the markers; evidence comments are left out.
  const rules = ruleLines(rulesBlock(read('docs', 'rules-for-code.md')));
  expect(rules.filter((l) => l.startsWith('- ')).length, 'rules, not lines').toBe(8);
  const flat = collapse(text);
  for (const rule of rules) expect(flat, rule).toContain(collapse(rule));
  expect(text).not.toContain('<!-- evidence');

  // The five globals and dbox, at the pinned URLs, at the end of body.
  const urls = pinnedScripts();
  expect(urls.length).toBe(6);
  for (const u of urls) expect(text, u).toContain(u);
  expect(text).toContain('end of `<body>`');
});

function pinnedScripts() {
  const html = read('static', 'examples', 'columns', 'index.html');
  return [...html.matchAll(/<script src="(https:[^"]+)"/g)].map((m) => m[1]);
}

fileTest('llms.txt carries the intro\'s chain, and says what the reference is', async ({ request }) => {
  const text = await (await request.get('/docs/llms.txt')).text();
  const chain = read('docs', 'intro.md').match(/```js\n([\s\S]*?)```/)[1];
  expect(text).toContain(chain);
  expect(text).toContain('index.d.ts');
  expect(text).toContain(SITE + 'getting-started.md');
});

fileTest('llms-full.txt carries every example\'s code', async ({ request }) => {
  const res = await request.get('/docs/llms-full.txt');
  expect(res.status()).toBe(200);
  const full = collapse(await res.text());
  for (const { name } of EXAMPLES) {
    const code = collapse(read('static', 'examples', name, 'chart.js'));
    expect(full.includes(code), `llms-full.txt has ${name}/chart.js`).toBe(true);
  }
});

fileTest('llms-full.txt opens with the load order and the rules, before any page', async ({ request }) => {
  const text = await (await request.get('/docs/llms-full.txt')).text();
  const firstPage = text.indexOf('\n## Getting started');
  expect(firstPage, 'a first page').toBeGreaterThan(0);
  const before = text.slice(0, firstPage);
  for (const u of pinnedScripts()) expect(before, u).toContain(u);
  for (const rule of ruleLines(rulesBlock(read('docs', 'rules-for-code.md'))).filter((l) => l.startsWith('- '))) {
    expect(collapse(before), rule).toContain(collapse(rule.replace(/\n.*/, '')));
  }
  // Each file's description says what that file is.
  const full = text.match(/^> (.*)$/m)[1];
  const index = (await (await request.get('/docs/llms.txt')).text()).match(/^> (.*)$/m)[1];
  expect(full).not.toBe(index);
  expect(index).toMatch(/link/);
  expect(full).not.toMatch(/link to every page/);
});

fileTest('both files run intro, getting started, rules, charts, guides, migration, limitations, reference, not maintained, contributing', async ({ request }) => {
  const rank = (url) => {
    const p = new URL(url, SITE).pathname;
    if (/^\/docs\/?(index\.md)?$/.test(p)) return 0;
    return [null, /getting-started/, /rules-for-code/, /\/charts\//, /\/guides\//, /migrating-from-0-1-9/, /known-limitations/, /\/reference/, /not-maintained/, /contributing/].findIndex((g, i) => g && g.test(p));
  };
  const idx = await (await request.get('/docs/llms.txt')).text();
  const links = [...idx.matchAll(/^- \[[^\]]*\]\((\S+?)\)/gm)].map((m) => m[1]);
  const ranks = links.map(rank);
  expect(ranks.every((r) => r >= 0), 'every link is in a group').toBe(true);
  expect(ranks, 'llms.txt order').toEqual([...ranks].sort((a, b) => a - b));
  expect(new Set(ranks).size).toBe(10);

  const full = await (await request.get('/docs/llms-full.txt')).text();
  const heads = ['\n## dbox\n', '\n## Getting started', '\n## Rules for code', '\n## Bars', '\n## Dark pages', '\n## Migrating from 0.1.9', '\n## Known limitations', '\n## dbox API reference', '\n## Packages not maintained', '\n## Contributing'];
  const at = heads.map((h) => full.indexOf(h));
  heads.forEach((h, i) => expect(at[i], h).toBeGreaterThan(-1));
  expect(at, 'llms-full order').toEqual([...at].sort((a, b) => a - b));
});

fileTest('every doc route has a raw markdown twin, with no imports, pathname links or Example tags', async ({ request }) => {
  const routes = builtDocRoutes();
  expect(routes.length).toBeGreaterThan(20);
  let withExamples = 0;
  for (const route of routes) {
    const url = route === '/docs' ? '/docs/index.md' : route + '.md';
    const res = await request.get(url);
    expect(res.status(), url).toBe(200);
    const raw = await res.text();
    expect(hasImportLine(raw), `${url} has no import line`).toBe(false);
    expect(raw, `${url} has no pathname: link`).not.toContain('pathname:');
    expect(raw, `${url} has no <Example`).not.toContain('<Example');
    // Each <Example name="X"> in the source leaves a link to the live example.
    const src = sourceOf(route);
    for (const [, name] of (src || '').matchAll(/<Example\s+name="([^"]+)"/g)) {
      withExamples++;
      expect(raw, `${url} links ${name}`).toContain(`${SITE}examples/${name}/index.html`);
    }
  }
  expect(withExamples, 'pages with examples were checked').toBeGreaterThanOrEqual(EXAMPLES.length - 5);
  const columns = collapse(await (await request.get('/docs/charts/columns.md')).text());
  expect(columns).toContain(collapse(read('static', 'examples', 'columns', 'chart.js')));
  expect(columns).toContain(SITE + 'examples/columns/expected.png');
  expect(columns).toContain(SITE + 'examples/columns/data.csv');
});

fileTest('no pathname: link or Example tag is left in llms.txt or llms-full.txt', async ({ request }) => {
  for (const f of ['llms.txt', 'llms-full.txt']) {
    const t = await (await request.get('/docs/' + f)).text();
    expect(t, f).not.toContain('pathname:');
    expect(t, f).not.toContain('<Example');
    expect(hasImportLine(t), f).toBe(false);
  }
});

fileTest('the import check can fail', () => {
  expect(hasImportLine('text\nimport Example from "@site/src/components/Example";\nmore')).toBe(true);
  expect(hasImportLine('no  imports here, important')).toBe(false);
  expect(hasImportLine('```js\nimport * as dbox from "x";\n```')).toBe(false);
});

fileTest('AGENTS.md and the rules page hold the same rules', () => {
  expect(rulesBlock(read('AGENTS.md'))).toBe(rulesBlock(read('docs', 'rules-for-code.md')));
});

// The weekly run sets DBOX_CORE_DIR to a core checkout.
fileTest('core\'s AGENTS.md holds the same rules', () => {
  test.skip(!process.env.DBOX_CORE_DIR, 'DBOX_CORE_DIR is not set');
  const core = fs.readFileSync(path.join(process.env.DBOX_CORE_DIR, 'AGENTS.md'), 'utf8');
  expect(rulesBlock(core)).toBe(rulesBlock(read('docs', 'rules-for-code.md')));
});
