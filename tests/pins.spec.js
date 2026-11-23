const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const GLOBALS = ['d3', 'lodash', 'topojson', 'd3-tip', 'leaflet'];

function pages() {
  const dir = path.join(root, 'static', 'examples');
  const found = fs.existsSync(dir)
    ? fs.readdirSync(dir)
        .map((d) => path.join(dir, d, 'index.html'))
        .filter((f) => fs.existsSync(f))
    : [];
  return [path.join(__dirname, 'fixtures', 'example-pins.html'), ...found];
}

function scripts(file) {
  const html = fs.readFileSync(file, 'utf8');
  return [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
}

function jsdelivr(src) {
  const m = src.match(/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/);
  return m && { name: m[1], version: m[2], file: m[3] };
}

test('every example loads the five globals, in order, before dbox', async () => {
  for (const file of pages()) {
    const srcs = scripts(file);
    const { readPin, dboxUrl } = await import('../scripts/pin.mjs');
    const names = srcs.slice(0, 5).map((s) => (jsdelivr(s) || {}).name);
    expect(names, file).toEqual(GLOBALS);
    expect(srcs[5], file).toBe(dboxUrl(readPin(), 'dist/dbox.min.js'));
    expect(srcs[6], file).toBe('chart.js');
    expect(srcs.length, file).toBe(7);
  }
});

test('every global is the version the repo tests', () => {
  for (const file of pages()) {
    for (const src of scripts(file)) {
      const j = jsdelivr(src);
      if (!j || !GLOBALS.includes(j.name)) continue;
      expect(j.version, file + ' ' + j.name).toBe(pkg.devDependencies[j.name]);
      const onDisk = path.join(root, 'node_modules', j.name, j.file);
      expect(fs.existsSync(onDisk), file + ' ' + src + ' is not in node_modules').toBe(true);
    }
  }
});

test('dbox is the pinned version', async () => {
  const { readPin, dboxUrl } = await import('../scripts/pin.mjs');
  const expected = dboxUrl(readPin(), 'dist/dbox.min.js');
  for (const file of pages()) {
    const core = scripts(file)[5];
    expect(core, file).toBe(expected);
  }
});

test('CI never builds against a local path', async () => {
  const { readPin } = await import('../scripts/pin.mjs');
  if (process.env.CI) expect(readPin().source).not.toBe('path');
});
